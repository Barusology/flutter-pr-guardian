import { dartContext } from '../dartContext.js';

export function fileContext(file) {
  return file.context ?? dartContext(file.source ?? '');
}

export function changedLineSet(file) {
  return new Set((file.changedLines ?? file.addedLines?.map(({ line }) => line) ?? []).map(Number));
}

export function changedInRange(file, startLine, endLine) {
  const changed = changedLineSet(file);
  for (const line of changed) {
    if (line >= startLine && line <= endLine) return true;
  }
  return false;
}

export function makeFinding(ruleId, severity, confidence, file, line, title, why, fix) {
  return { ruleId, severity, confidence, file, line, title, why, fix };
}

export function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
