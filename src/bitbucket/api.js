import api, { route } from '@forge/api';
import { hasRepositoryAdminPermission } from './authorization.js';

export class BitbucketApiError extends Error {
  constructor(status, operation) {
    super(`Bitbucket ${operation} request failed with HTTP ${status}.`);
    this.name = 'BitbucketApiError';
    this.status = status;
    this.operation = operation;
  }
}

function unwrapUuid(value) {
  return String(value).replace(/^\{|\}$/g, '');
}

async function ensureOk(response, operation) {
  if (!response.ok) {
    throw new BitbucketApiError(response.status, operation);
  }
  return response;
}

export async function getPullRequest(workspaceId, repositoryId, pullRequestId) {
  const response = await api.asApp().requestBitbucket(
    route`/2.0/repositories/${unwrapUuid(workspaceId)}/${unwrapUuid(repositoryId)}/pullrequests/${pullRequestId}`,
  );
  return ensureOk(response, 'pull request').then((okResponse) => okResponse.json());
}

export async function getPullRequestDiff(workspaceId, repositoryId, pullRequestId) {
  const response = await api.asApp().requestBitbucket(
    route`/2.0/repositories/${unwrapUuid(workspaceId)}/${unwrapUuid(repositoryId)}/pullrequests/${pullRequestId}/diff`,
    { headers: { Accept: 'text/plain' } },
  );
  return ensureOk(response, 'pull request diff').then((okResponse) => okResponse.text());
}

export async function getFileAtCommit(workspaceId, repositoryId, commit, filePath) {
  const pathSegments = filePath.split('/');
  if (
    pathSegments.length === 0 ||
    pathSegments.some(
      (segment) =>
        segment.length === 0 ||
        segment === '.' ||
        segment === '..' ||
        /[\\?#]/.test(segment),
    )
  ) {
    throw new BitbucketApiError(400, 'source file path is invalid');
  }
  const sourcePath = pathSegments.reduce(
    (currentPath, segment) => route`${currentPath}/${segment}`,
    route`/2.0/repositories/${unwrapUuid(workspaceId)}/${unwrapUuid(repositoryId)}/src/${commit}`,
  );
  const response = await api.asApp().requestBitbucket(
    sourcePath,
    { headers: { Accept: 'text/plain' } },
  );
  await ensureOk(response, 'source file');
  const contentLength = Number(response.headers.get('content-length'));
  if (Number.isFinite(contentLength) && contentLength > 512 * 1024) {
    throw new BitbucketApiError(413, 'source file exceeds the 512 KiB analysis limit');
  }
  return response.text();
}

export async function assertCurrentUserIsRepositoryAdmin(workspaceId, repositoryId) {
  const normalizedWorkspaceId = unwrapUuid(workspaceId);
  const normalizedRepositoryId = unwrapUuid(repositoryId);
  const response = await api.asUser().requestBitbucket(
    route`/2.0/user/workspaces/${normalizedWorkspaceId}/permissions/repositories?q=repository.uuid="${normalizedRepositoryId}"`,
    { headers: { Accept: 'application/json' } },
  );
  await ensureOk(response, 'repository permission');
  const permissions = await response.json();
  if (!Array.isArray(permissions.values)) {
    throw new TypeError('Bitbucket returned an invalid repository permission response.');
  }
  return hasRepositoryAdminPermission(permissions.values, normalizedRepositoryId);
}
