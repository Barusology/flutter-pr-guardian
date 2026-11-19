import { analyzeBitbucketPullRequest } from './analyze.js';
import { getMergeCheckResponse } from './mergePolicy.js';
import { getRepositoryConfig } from '../storage/config.js';

function requiredId(value, label) {
  if (typeof value !== 'string' || value.length === 0) {
    throw new TypeError(`The merge-check event is missing its ${label}.`);
  }
  return value.replace(/^\{|\}$/g, '');
}

export async function mergeCheck(event) {
  const workspaceId = requiredId(event.workspace?.uuid, 'workspace UUID');
  const repositoryId = requiredId(event.repository?.uuid, 'repository UUID');
  const pullRequestId = event.pullrequest?.id;
  if (!Number.isInteger(pullRequestId) || pullRequestId < 1) {
    throw new TypeError('The merge-check event is missing a valid pull request ID.');
  }

  const config = await getRepositoryConfig(repositoryId);
  const analysis = await analyzeBitbucketPullRequest({
    workspaceId,
    repositoryId,
    pullRequestId,
    config,
  });
  return getMergeCheckResponse(analysis);
}
