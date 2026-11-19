import { changedInRange, fileContext, makeFinding } from './shared.js';

function callEnd(context, openIndex) {
  return context.pairs.get(openIndex);
}

export function analyze({ files = [] }) {
  const findings = [];

  for (const file of files) {
    if (!file.path?.endsWith('.dart') || file.isBinary) continue;
    const context = fileContext(file);
    const collectionPattern = /\.collection\s*\(/g;
    let collection = collectionPattern.exec(context.code);

    while (collection) {
      const start = collection.index;
      const preceding = context.code.slice(Math.max(0, start - 240), start);
      if (!/\bFirebaseFirestore\s*\.\s*instance\b/.test(preceding)) {
        collection = collectionPattern.exec(context.code);
        continue;
      }

      const openIndex = collection.index + collection[0].lastIndexOf('(');
      const closeIndex = callEnd(context, openIndex);
      if (closeIndex === undefined) {
        collection = collectionPattern.exec(context.code);
        continue;
      }

      const statementEnd = context.code.indexOf(';', closeIndex);
      const endLimit = statementEnd < 0 ? Math.min(context.code.length, closeIndex + 1200) : statementEnd;
      const terminalPattern = /\.(?:snapshots|get)\s*\(/g;
      terminalPattern.lastIndex = closeIndex + 1;
      const terminal = terminalPattern.exec(context.code.slice(0, endLimit));
      const prefix = context.code.slice(0, start);
      const assignedQuery = prefix.match(/\b(?:final|var)\s+([A-Za-z_$][\w$]*)\s*=\s*FirebaseFirestore\s*\.\s*instance\s*$/);
      const variableTerminal = assignedQuery
        ? new RegExp(`\\b${assignedQuery[1]}\\s*\\.\\s*(?:snapshots|get)\\s*\\(`).exec(
            context.code.slice(statementEnd < 0 ? closeIndex + 1 : statementEnd + 1),
          )
        : null;
      if (!terminal && !variableTerminal) {
        collection = collectionPattern.exec(context.code);
        continue;
      }

      const end = terminal
        ? terminal.index + terminal[0].length
        : (statementEnd < 0 ? closeIndex + 1 : statementEnd + 1) + variableTerminal.index + variableTerminal[0].length;
      const chain = context.code.slice(start, endLimit);
      const startLine = context.lineAt(start);
      const endLine = context.lineAt(end);
      if (!/\.limit\s*\(/.test(chain) && !/\.where\s*\(/.test(chain) && changedInRange(file, startLine, endLine)) {
        findings.push(
          makeFinding(
            'R04',
            'medium',
            'medium',
            file.path,
            startLine,
            'Unbounded Firestore query',
            'The query can read an increasing number of documents as the collection grows, increasing latency and read costs.',
            'Add a selective \`.where(...)\` filter or a bounded \`.limit(...)\` before calling \`.get()\` or \`.snapshots()\`.',
          ),
        );
      }

      collectionPattern.lastIndex = closeIndex + 1;
      collection = collectionPattern.exec(context.code);
    }
  }

  return findings;
}
