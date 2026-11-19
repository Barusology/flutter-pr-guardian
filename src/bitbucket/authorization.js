function normalizeUuid(value) {
  return String(value).replace(/[{}]/g, '').toLowerCase();
}

export function hasRepositoryAdminPermission(values, repositoryId) {
  const expectedId = normalizeUuid(repositoryId);
  return values.some(
    (value) =>
      normalizeUuid(value.repository?.uuid ?? '') === expectedId && value.permission === 'admin',
  );
}
