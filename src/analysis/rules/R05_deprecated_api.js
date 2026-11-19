import { changedInRange, fileContext, makeFinding } from './shared.js';

export const DEFAULT_DEPRECATED_APIS = [
  { id: 'WillPopScope', replacement: 'PopScope' },
  { id: 'RaisedButton', replacement: 'ElevatedButton' },
  { id: 'FlatButton', replacement: 'TextButton' },
  { id: 'OutlineButton', replacement: 'OutlinedButton' },
  {
    id: 'Scaffold.of(context).showSnackBar',
    replacement: 'ScaffoldMessenger.of(context).showSnackBar',
    pattern: /\bScaffold\s*\.\s*of\s*\(\s*context\s*\)\s*\.\s*showSnackBar\b/,
  },
];

function lineMatches(code, pattern) {
  const matches = [];
  let match = pattern.exec(code);
  while (match) {
    matches.push(match.index);
    if (!pattern.global) break;
    match = pattern.exec(code);
  }
  pattern.lastIndex = 0;
  return matches;
}

export function analyze({ files = [], config = {} }) {
  const findings = [];
  const configuredIds = config.deprecatedApiIds;
  const deprecatedApis = DEFAULT_DEPRECATED_APIS.filter(
    ({ id }) => !Array.isArray(configuredIds) || configuredIds.includes(id),
  );

  for (const file of files) {
    if (!file.path?.endsWith('.dart') || file.isBinary) continue;
    const context = fileContext(file);

    for (const api of deprecatedApis) {
      const pattern = api.pattern ?? new RegExp(`\\b${api.id}\\b`, 'g');
      for (const offset of lineMatches(context.code, pattern)) {
        const line = context.lineAt(offset);
        if (!changedInRange(file, line, line)) continue;
        findings.push(
          makeFinding(
            'R05',
            'low',
            'high',
            file.path,
            line,
            `Deprecated API: ${api.id}`,
            `${api.id} is deprecated or removed in current Flutter releases and may stop compiling after an SDK upgrade.`,
            `Replace \`${api.id}\` with \`${api.replacement}\`.`,
          ),
        );
      }
    }
  }

  return findings;
}
