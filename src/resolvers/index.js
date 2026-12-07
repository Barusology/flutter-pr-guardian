import { makeResolver } from '@forge/resolver';
import { assertCurrentUserIsRepositoryAdmin } from '../bitbucket/api.js';
import { getOrAnalyzeBitbucketPullRequest } from '../bitbucket/analyze.js';
import { getRepositoryConfig, saveRepositoryConfig } from '../storage/config.js';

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

function assertAppIsLicensed(context) {
  // Forge supplies context.license for paid Marketplace apps in production.
  // It is absent in development, custom environments, and apps that are not
  // Marketplace-listed, so those environments remain usable for testing.
  if (context?.license && context.license.active !== true) {
    throw new Error('Flutter PR Guardian requires an active Marketplace license.');
  }
}

const resolverDefinitions = {
  getRepositoryConfig: async ({ context }) => {
    assertAppIsLicensed(context);
    return getRepositoryConfig(getRepositoryId(context));
  },

  saveRepositoryConfig: async ({ context, payload }) => {
    assertAppIsLicensed(context);
    const repositoryId = getRepositoryId(context);
    if (!(await assertCurrentUserIsRepositoryAdmin(getWorkspaceId(context), repositoryId))) {
      throw new Error('Only Bitbucket repository administrators can change Flutter PR Guardian settings.');
    }
    return saveRepositoryConfig(repositoryId, payload);
  },

  getPullRequestAnalysis: async ({ context, payload }) => {
    assertAppIsLicensed(context);
    const repositoryId = getRepositoryId(context);
    const config = await getRepositoryConfig(repositoryId);
    return getOrAnalyzeBitbucketPullRequest({
      workspaceId: getWorkspaceId(context),
      repositoryId,
      pullRequestId: getPullRequestId(context),
      config,
      refresh: payload?.refresh === true,
    });
  },
};

// `makeResolver` is the package's function-based API. It avoids constructing
// the CommonJS default export, which Forge's bundler can otherwise represent
// as a namespace object at runtime.
export const handler = makeResolver(resolverDefinitions);
