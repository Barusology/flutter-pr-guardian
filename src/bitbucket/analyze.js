import { analyzePullRequest as runRules, DEFAULT_CONFIG } from '../analysis/engine.js';
import { parseDiff } from '../analysis/parseDiff.js';
import { BitbucketApiError, getFileAtCommit, getPullRequest, getPullRequestDiff } from './api.js';
import { getPullRequestResult, savePullRequestResult } from '../storage/results.js';

const SOURCE_CONCURRENCY = 10;

function isDartSource(file) {
  return file.status !== 'deleted' && !file.isBinary && file.path?.toLowerCase().endsWith('.dart');
}

async function mapWithConcurrency(items, concurrency, callback) {
  const results = new Array(items.length);
  let nextIndex = 0;

  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (nextIndex < items.length) {
      const currentIndex = nextIndex;
      nextIndex += 1;
      results[currentIndex] = await callback(items[currentIndex]);
    }
  });

  await Promise.all(workers);
  return results;
}

export async function analyzeBitbucketPullRequest({
  workspaceId,
  repositoryId,
  pullRequestId,
  config = DEFAULT_CONFIG,
  pullRequest,
}) {
  if (!workspaceId || !repositoryId || !pullRequestId) {
    throw new TypeError('Workspace, repository, and pull request identifiers are required.');
  }

  const details =
    pullRequest ?? (await getPullRequest(workspaceId, repositoryId, pullRequestId));
  const sourceCommit = details.source?.commit?.hash;
  const destinationCommit = details.destination?.commit?.hash ?? null;
  if (!sourceCommit) {
    throw new Error('Bitbucket did not return the pull request source commit hash.');
  }

  const diff = await getPullRequestDiff(workspaceId, repositoryId, pullRequestId);
  const parsedDiff = parseDiff(diff, config);
  const dartFiles = parsedDiff.files.filter(isDartSource);
  const sourceEntries = await mapWithConcurrency(dartFiles, SOURCE_CONCURRENCY, async (file) => {
    try {
      return [file.path, await getFileAtCommit(workspaceId, repositoryId, sourceCommit, file.path)];
    } catch (error) {
      if (
        error instanceof BitbucketApiError &&
        [400, 404, 413].includes(error.status)
      ) {
        console.warn(`Source unavailable or over the analysis limit for changed Dart file ${file.path} in pull request ${pullRequestId}.`);
        return [file.path, undefined];
      }
      throw error;
    }
  });
  const sources = Object.fromEntries(sourceEntries.filter(([, source]) => source !== undefined));
  const analysis = runRules({ diff, sources, config });
  const result = {
    ...analysis,
    sourceCommit,
    destinationCommit,
    configSignature: JSON.stringify(config),
    analyzedAt: new Date().toISOString(),
  };

  await savePullRequestResult(repositoryId, pullRequestId, result);
  return result;
}

export async function getOrAnalyzeBitbucketPullRequest({
  workspaceId,
  repositoryId,
  pullRequestId,
  config,
  refresh = false,
}) {
  const details = await getPullRequest(workspaceId, repositoryId, pullRequestId);
  const cached = refresh ? null : await getPullRequestResult(repositoryId, pullRequestId);
  if (
    cached &&
    cached.sourceCommit === details.source?.commit?.hash &&
    cached.destinationCommit === (details.destination?.commit?.hash ?? null) &&
    cached.configSignature === JSON.stringify(config ?? DEFAULT_CONFIG)
  ) {
    return cached;
  }

  return analyzeBitbucketPullRequest({
    workspaceId,
    repositoryId,
    pullRequestId,
    config,
    pullRequest: details,
  });
}
