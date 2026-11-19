import Resolver from '@forge/resolver';
import { assertCurrentUserIsRepositoryAdmin } from '../bitbucket/api.js';
import { getOrAnalyzeBitbucketPullRequest } from '../bitbucket/analyze.js';
import { getRepositoryConfig, saveRepositoryConfig } from '../storage/config.js';

const resolver = new Resolver();

function getRepositoryId(context) {
  const repositoryId = context?.extension?.repository?.uuid;
  if (typeof repositoryId !== 'string' || repositoryId.length === 0) {
    throw new TypeError('This Bitbucket page did not provide a repository UUID.');
  }
  return repositoryId.replace(/^\{|\}$/g, '');
}

function getWorkspaceId(context) {
  const workspaceId = context?.workspaceId;
  if (typeof workspaceId !== 'string' || workspaceId.length === 0) {
    throw new TypeError('This Bitbucket page did not provide a workspace ID.');
  }
  return workspaceId.replace(/^\{|\}$/g, '');
}

function getPullRequestId(context) {
  const pullRequestId =
    context?.extension?.pullRequest?.id ??
    context?.extension?.pullrequest?.id;
  if (!Number.isInteger(pullRequestId) || pullRequestId < 1) {
    throw new TypeError('This Bitbucket page did not provide a pull request ID.');
  }
  return pullRequestId;
}

resolver.define('getRepositoryConfig', async ({ context }) => {
  return getRepositoryConfig(getRepositoryId(context));
});

resolver.define('saveRepositoryConfig', async ({ context, payload }) => {
  const repositoryId = getRepositoryId(context);
  if (!(await assertCurrentUserIsRepositoryAdmin(getWorkspaceId(context), repositoryId))) {
    throw new Error('Only Bitbucket repository administrators can change Flutter PR Guardian settings.');
  }
  return saveRepositoryConfig(repositoryId, payload);
});

resolver.define('getPullRequestAnalysis', async ({ context, payload }) => {
  const repositoryId = getRepositoryId(context);
  const config = await getRepositoryConfig(repositoryId);
  return getOrAnalyzeBitbucketPullRequest({
    workspaceId: getWorkspaceId(context),
    repositoryId,
    pullRequestId: getPullRequestId(context),
    config,
    refresh: payload?.refresh === true,
  });
});

export const handler = resolver.getDefinitions();
