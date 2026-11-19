import { parseDiff } from './parseDiff.js';
import { evaluateVerdict } from './severity.js';
import { analyze as analyzeContextAfterAwait } from './rules/R01_context_after_await.js';
import { analyze as analyzeUndisposedResource } from './rules/R02_undisposed_resource.js';
import { analyze as analyzeStreamInBuild } from './rules/R03_stream_in_build.js';
import { analyze as analyzeUnboundedQuery } from './rules/R04_unbounded_query.js';
import { analyze as analyzeDeprecatedApi } from './rules/R05_deprecated_api.js';
import { analyze as analyzeNoTests } from './rules/R06_no_tests.js';
import { analyze as analyzeSecrets } from './rules/R07_secrets.js';
import { analyze as analyzeReadModifyWrite } from './rules/R08_read_modify_write.js';

export const DEFAULT_CONFIG = {
  enabledRules: {
    R01: true,
    R02: true,
    R03: true,
    R04: true,
    R05: true,
    R06: true,
    R07: true,
    R08: true,
  },
  blockOnSeverity: 'high',
  minimumConfidence: 'medium',
  ignorePaths: ['**/*.g.dart', '**/*.freezed.dart', '**/generated/**'],
  noTestsAddedLinesThreshold: 20,
  maxFiles: 50,
  maxLinesPerFile: 500,
  maxDiffBytes: 512 * 1024,
  maxSourceBytes: 512 * 1024,
  maxFindings: 50,
};

const RULES = [
  ['R01', analyzeContextAfterAwait],
  ['R02', analyzeUndisposedResource],
  ['R03', analyzeStreamInBuild],
  ['R04', analyzeUnboundedQuery],
  ['R05', analyzeDeprecatedApi],
  ['R06', analyzeNoTests],
  ['R07', analyzeSecrets],
  ['R08', analyzeReadModifyWrite],
];

const SEVERITY_ORDER = { high: 0, medium: 1, low: 2 };

function matchesGlob(path, glob) {
  const escaped = glob
    .replace(/[.+^${}()|[\]\\]/g, '\\$&')
    .replace(/\*\*/g, '\u0000')
    .replace(/\*/g, '[^/]*')
    .replace(/\u0000/g, '.*');
  return new RegExp(`^${escaped}$`).test(path);
}

function isIgnored(path, globs) {
  return globs.some((glob) => matchesGlob(path, glob));
}

function sortFindings(findings) {
  return findings.sort(
    (left, right) =>
      (SEVERITY_ORDER[left.severity] ?? 3) - (SEVERITY_ORDER[right.severity] ?? 3) ||
      String(left.file ?? '').localeCompare(String(right.file ?? '')) ||
      (left.line ?? 0) - (right.line ?? 0) ||
      left.ruleId.localeCompare(right.ruleId),
  );
}

function dedupeFindings(findings) {
  const seen = new Set();
  return findings.filter((finding) => {
    const key = [finding.ruleId, finding.file, finding.line, finding.title].join('|');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function countsBySeverity(findings) {
  return findings.reduce(
    (counts, finding) => {
      counts[finding.severity] += 1;
      return counts;
    },
    { high: 0, medium: 0, low: 0 },
  );
}

export function analyzePullRequest({ diff, sources = {}, config = {} }) {
  const settings = { ...DEFAULT_CONFIG, ...config };
  settings.enabledRules = { ...DEFAULT_CONFIG.enabledRules, ...config.enabledRules };
  settings.ignorePaths = config.ignorePaths ?? DEFAULT_CONFIG.ignorePaths;

  const parsed = parseDiff(diff, {
    maxFiles: settings.maxFiles,
    maxLinesPerFile: settings.maxLinesPerFile,
    maxDiffBytes: settings.maxDiffBytes,
  });
  const partialReasons = [...parsed.partialReasons];
  const files = parsed.files.map((file) => {
    if (file.isBinary || !file.path?.endsWith('.dart')) return file;
    if (isIgnored(file.path, settings.ignorePaths)) return { ...file, ignored: true };

    const source = sources[file.path];
    if (typeof source !== 'string') {
      partialReasons.push(`Source content was unavailable for ${file.path}.`);
      return file;
    }
    if (new TextEncoder().encode(source).length > settings.maxSourceBytes) {
      partialReasons.push(`${file.path} exceeds the ${settings.maxSourceBytes}-byte source limit.`);
      return { ...file, oversized: true };
    }
    return { ...file, source };
  });

  const activeFiles = files.filter((file) => !file.ignored && !file.oversized);
  const hasDartChanges = files.some(
    (file) => file.path?.endsWith('.dart') && file.status !== 'deleted',
  );
  const findings = [];

  if (hasDartChanges) {
    for (const [ruleId, analyze] of RULES) {
      if (settings.enabledRules[ruleId] === false) continue;
      findings.push(...analyze({ files: activeFiles, config: settings }));
    }
  }

  const allFindings = sortFindings(dedupeFindings(findings));
  const omittedCount = Math.max(0, allFindings.length - settings.maxFindings);
  const visibleFindings = allFindings.slice(0, settings.maxFindings);
  const verdict = evaluateVerdict(visibleFindings, settings);

  return {
    verdict: hasDartChanges ? verdict.verdict : 'PASS',
    findings: visibleFindings,
    counts: countsBySeverity(visibleFindings),
    omittedCount,
    partial: partialReasons.length > 0,
    partialReasons: [...new Set(partialReasons)],
    noDartChanges: !hasDartChanges,
  };
}
