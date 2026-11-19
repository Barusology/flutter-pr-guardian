import assert from 'node:assert/strict';
import test from 'node:test';
import { hasRepositoryAdminPermission } from '../../src/bitbucket/authorization.js';

test('matches an admin permission for the selected repository UUID', () => {
  assert.equal(
    hasRepositoryAdminPermission(
      [{ repository: { uuid: '{abc-123}' }, permission: 'admin' }],
      'abc-123',
    ),
    true,
  );
});

test('does not grant access for read, write, or a different repository', () => {
  const permissions = [
    { repository: { uuid: '{abc-123}' }, permission: 'write' },
    { repository: { uuid: '{def-456}' }, permission: 'admin' },
  ];

  assert.equal(hasRepositoryAdminPermission(permissions, 'abc-123'), false);
});
