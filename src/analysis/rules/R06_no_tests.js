import { makeFinding } from './shared.js';

function isGenerated(path) {
  return /\.(?:g|freezed)\.dart$/i.test(path) || /(?:^|\/)generated(?:\/|$)/i.test(path);
}

function isDartTest(path) {
  return /(?:^|\/)(?:test|integration_test)\//i.test(path);
}

export function analyze({ files = [], config = {} }) {
  const threshold = config.noTestsAddedLinesThreshold ?? 20;
  const changedTestsExist = files.some(
    (file) => file.status !== 'deleted' && isDartTest(file.path ?? ''),
  );
  if (changedTestsExist) return [];

  const addedLines = files
    .filter(
      (file) =>
        file.status !== 'deleted' &&
        /^lib\/.*\.dart$/i.test(file.path ?? '') &&
        !isGenerated(file.path),
    )
    .reduce((total, file) => total + (file.addedLines?.length ?? 0), 0);

  if (addedLines < threshold) return [];

  return [
    makeFinding(
      'R06',
      'low',
      'high',
      null,
      null,
      'Dart changes without tests',
      `The pull request adds ${addedLines} lines under lib/ without adding or changing a Dart test or integration test.`,
      'Add or update a focused test under test/ or integration_test/ for the changed behavior.',
    ),
  ];
}
