import { kvs } from '@forge/kvs';
import { DEFAULT_CONFIG } from '../analysis/engine.js';

const RULE_IDS = Object.keys(DEFAULT_CONFIG.enabledRules);
const VALID_LEVELS = new Set(['low', 'medium', 'high']);
const MAX_IGNORED_PATHS = 100;
const MAX_PATH_LENGTH = 200;

function repositoryKey(repositoryId) {
  return `config:${String(repositoryId).replace(/[{}]/g, '')}`;
}

export function validateConfig(value, base = DEFAULT_CONFIG) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError('Configuration must be an object.');
  }

  const enabledInput = value.enabledRules ?? base.enabledRules;
  if (!enabledInput || typeof enabledInput !== 'object' || Array.isArray(enabledInput)) {
    throw new TypeError('enabledRules must be an object of boolean values.');
  }

  const enabledRules = { ...base.enabledRules };
  for (const [ruleId, enabled] of Object.entries(enabledInput)) {
    if (!RULE_IDS.includes(ruleId) || typeof enabled !== 'boolean') {
      throw new TypeError(`Invalid enabled rule setting: ${ruleId}.`);
    }
    enabledRules[ruleId] = enabled;
  }

  const blockOnSeverity = value.blockOnSeverity ?? base.blockOnSeverity;
  const minimumConfidence = value.minimumConfidence ?? base.minimumConfidence;
  if (!VALID_LEVELS.has(blockOnSeverity) || !VALID_LEVELS.has(minimumConfidence)) {
    throw new TypeError('Severity and confidence must be low, medium, or high.');
  }

  const threshold = Number(value.noTestsAddedLinesThreshold ?? base.noTestsAddedLinesThreshold);
  if (!Number.isInteger(threshold) || threshold < 0 || threshold > 500) {
    throw new TypeError('The no-tests line threshold must be an integer from 0 to 500.');
  }

  const ignorePaths = value.ignorePaths ?? base.ignorePaths;
  if (
    !Array.isArray(ignorePaths) ||
    ignorePaths.length > MAX_IGNORED_PATHS ||
    ignorePaths.some(
      (pattern) => typeof pattern !== 'string' || pattern.length === 0 || pattern.length > MAX_PATH_LENGTH,
    )
  ) {
    throw new TypeError('ignorePaths must contain up to 100 non-empty patterns of at most 200 characters.');
  }

  return {
    ...DEFAULT_CONFIG,
    ...base,
    enabledRules,
    blockOnSeverity,
    minimumConfidence,
    ignorePaths,
    noTestsAddedLinesThreshold: threshold,
  };
}

export async function getRepositoryConfig(repositoryId) {
  const stored = await kvs.get(repositoryKey(repositoryId));
  return stored === undefined ? { ...DEFAULT_CONFIG } : validateConfig(stored);
}

export async function saveRepositoryConfig(repositoryId, value) {
  const current = await getRepositoryConfig(repositoryId);
  const merged = validateConfig(
    {
      ...current,
      ...value,
      enabledRules: {
        ...current.enabledRules,
        ...(value.enabledRules ?? {}),
      },
    },
    current,
  );
  await kvs.set(repositoryKey(repositoryId), merged);
  return merged;
}
