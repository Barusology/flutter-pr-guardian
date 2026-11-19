import { changedInRange, fileContext, makeFinding } from './shared.js';

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function analyze({ files = [] }) {
  const findings = [];

  for (const file of files) {
    if (!file.path?.endsWith('.dart') || file.isBinary) continue;
    const context = fileContext(file);

    for (const method of context.methods) {
      if (!changedInRange(file, method.startLine, method.endLine)) continue;
      const methodCode = context.code.slice(method.bodyStart, method.bodyEnd);
      const getPattern = /\b([A-Za-z_$][\w$.]*)\s*\.\s*get\s*\(/g;
      let getMatch = getPattern.exec(methodCode);

      while (getMatch) {
        const reference = getMatch[1];
        const referencePattern = escapeRegExp(reference);
        const readDeclaration = new RegExp(
          `\\b(?:final|var|[\\w<>?]+)\\s+([A-Za-z_$][\\w$]*)\\s*=\\s*(?:await\\s+)?${referencePattern}\\s*\\.\\s*get\\s*\\(`,
        );
        const readVariable = readDeclaration.exec(methodCode.slice(0, getMatch.index + getMatch[0].length));
        if (!readVariable) {
          getPattern.lastIndex = getMatch.index + getMatch[0].length;
          getMatch = getPattern.exec(methodCode);
          continue;
        }

        const updatePattern = new RegExp(
          `\\b${referencePattern}\\s*\\.\\s*(?:update|set)\\s*\\(`,
          'g',
        );
        updatePattern.lastIndex = getMatch.index + getMatch[0].length;
        const updateMatch = updatePattern.exec(methodCode);
        if (!updateMatch) {
          getPattern.lastIndex = getMatch.index + getMatch[0].length;
          getMatch = getPattern.exec(methodCode);
          continue;
        }

        const updateOpen = updateMatch.index + updateMatch[0].lastIndexOf('(');
        const updateClose = context.pairs.get(method.bodyStart + updateOpen);
        const updateBody = updateClose === undefined
          ? methodCode.slice(updateOpen + 1)
          : methodCode.slice(updateOpen + 1, updateClose - method.bodyStart);
        const beforeUpdate = methodCode.slice(getMatch.index, updateMatch.index);
        const readName = readVariable[1];
        const derivedVariables = [...beforeUpdate.matchAll(
          new RegExp(
            `\\b(?:final|var|int|num|double)\\s+([A-Za-z_$][\\w$]*)\\s*=\\s*${escapeRegExp(readName)}\\s*(?:\\[[^\\]]+\\]|\\.\\w+)`,
            'g',
          ),
        )].map((match) => match[1]);
        const computedFromRead =
          new RegExp(`\\b${escapeRegExp(readName)}\\s*(?:\\[[^\\]]+\\]|\\.\\w+)[^;{}]*[+-]\\s*\\d`).test(updateBody) ||
          derivedVariables.some((name) =>
            new RegExp(`\\b${escapeRegExp(name)}\\s*[+-]\\s*\\d`).test(updateBody),
          ) ||
          /\b[A-Za-z_$][\w$]*\s*(?:\+\+|--|\+=|-=)/.test(beforeUpdate);

        if (computedFromRead) {
          const line = context.lineAt(method.bodyStart + updateMatch.index);
          findings.push(
            makeFinding(
              'R08',
              'medium',
              /\brunTransaction\s*\(/.test(methodCode) ? 'low' : 'high',
              file.path,
              line,
              'Read-modify-write on a document',
              'Concurrent updates can overwrite one another when a value is read and later written back as a computed value.',
              'Use an atomic field operation such as `FieldValue.increment(...)` or perform the read and write in a transaction.',
            ),
          );
          break;
        }

        getPattern.lastIndex = getMatch.index + getMatch[0].length;
        getMatch = getPattern.exec(methodCode);
      }
    }
  }

  return findings;
}
