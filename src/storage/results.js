import { kvs } from '@forge/kvs';

const MAX_RESULT_BYTES = 200 * 1024;

function resultKey(repositoryId, pullRequestId) {
  const safeRepositoryId = String(repositoryId).replace(/[{}]/g, '');
  return `result:${safeRepositoryId}:${pullRequestId}`;
}

export async function getPullRequestResult(repositoryId, pullRequestId) {
  return kvs.get(resultKey(repositoryId, pullRequestId));
}

export async function savePullRequestResult(repositoryId, pullRequestId, value) {
  const size = new TextEncoder().encode(JSON.stringify(value)).length;
  if (size > MAX_RESULT_BYTES) {
    throw new RangeError(`Analysis result exceeds the ${MAX_RESULT_BYTES}-byte storage limit.`);
  }
  await kvs.set(resultKey(repositoryId, pullRequestId), value);
}
