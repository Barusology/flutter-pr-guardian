import { changedInRange, fileContext, makeFinding } from './shared.js';

const unsafeUse = /\bsetState\s*\(|\bNavigator\s*\.|\bScaffoldMessenger\s*\.|\bshowDialog\s*\(|\bcontext\s*\.(?!\s*mounted\b)/g;
const mountedGuard = /if\s*\(\s*!\s*(?:context\s*\.\s*)?mounted\s*\)\s*(?:return\b[^;]*;|\{\s*return\b[^;]*;\s*\})/;

export function analyze({ files = [] }) {
  const findings = [];

  for (const file of files) {
    if (!file.path?.endsWith('.dart') || file.isBinary) continue;
    const context = fileContext(file);

    for (const method of context.methods) {
      if (!method.async || !changedInRange(file, method.startLine, method.endLine)) continue;
      const methodCode = context.code.slice(method.bodyStart, method.bodyEnd);
      const awaitMatch = /\bawait\b/g.exec(methodCode);
      if (!awaitMatch) continue;

      const afterAwait = methodCode.slice(awaitMatch.index + awaitMatch[0].length);
      unsafeUse.lastIndex = 0;
      let use = unsafeUse.exec(afterAwait);
      if (!use || mountedGuard.test(afterAwait.slice(0, use.index))) continue;

      const absoluteOffset = method.bodyStart + awaitMatch.index + awaitMatch[0].length + use.index;
      const line = context.lineAt(absoluteOffset);
      findings.push(
        makeFinding(
          'R01',
          'high',
          'high',
          file.path,
          line,
          'Widget context used after await',
          'The widget may have been disposed while the asynchronous operation was running, so this UI action can use an invalid context.',
          'Add `if (!mounted) return;` (or `if (!context.mounted) return;`) immediately after the await and before using the widget context.',
        ),
      );
    }
  }

  return findings;
}
