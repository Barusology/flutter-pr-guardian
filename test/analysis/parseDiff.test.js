import assert from 'node:assert/strict';
import test from 'node:test';
import { parseDiff } from '../../src/analysis/parseDiff.js';

test('records added lines using new-file line numbers', () => {
  const parsed = parseDiff(
    'diff --git a/lib/a.dart b/lib/a.dart\n--- a/lib/a.dart\n+++ b/lib/a.dart\n@@ -1,2 +1,3 @@\n old\n+new line\n end\n',
  );

  assert.equal(parsed.files[0].path, 'lib/a.dart');
  assert.deepEqual(parsed.files[0].addedLines, [{ line: 2, text: 'new line' }]);
  assert.equal(parsed.partial, false);
});

test('recognizes renames and retains the destination path', () => {
  const parsed = parseDiff(
    'diff --git a/lib/old.dart b/lib/new.dart\nsimilarity index 100%\nrename from lib/old.dart\nrename to lib/new.dart\n',
  );

  assert.equal(parsed.files[0].status, 'renamed');
  assert.equal(parsed.files[0].oldPath, 'lib/old.dart');
  assert.equal(parsed.files[0].path, 'lib/new.dart');
});

test('tracks deleted and binary files without treating them as source additions', () => {
  const parsed = parseDiff(
    [
      'diff --git a/lib/deleted.dart b/lib/deleted.dart',
      'deleted file mode 100644',
      '--- a/lib/deleted.dart',
      '+++ /dev/null',
      '@@ -1 +0,0 @@',
      '-old',
      'diff --git a/assets/data.bin b/assets/data.bin',
      'Binary files a/assets/data.bin and b/assets/data.bin differ',
      '',
    ].join('\n'),
  );

  assert.equal(parsed.files[0].status, 'deleted');
  assert.deepEqual(parsed.files[0].addedLines, []);
  assert.equal(parsed.files[1].isBinary, true);
  assert.deepEqual(parsed.files[1].addedLines, []);
});

test('normalizes CRLF input while preserving added-line content', () => {
  const parsed = parseDiff(
    'diff --git a/lib/a.dart b/lib/a.dart\r\n--- a/lib/a.dart\r\n+++ b/lib/a.dart\r\n@@ -0,0 +1 @@\r\n+final value = 1;\r\n',
  );

  assert.deepEqual(parsed.files[0].addedLines, [{ line: 1, text: 'final value = 1;' }]);
});

test('marks analysis partial when configured file limits are exceeded', () => {
  const parsed = parseDiff(
    [
      'diff --git a/lib/a.dart b/lib/a.dart',
      '--- a/lib/a.dart',
      '+++ b/lib/a.dart',
      '@@ -0,0 +1 @@',
      '+final a = 1;',
      'diff --git a/lib/b.dart b/lib/b.dart',
      '--- a/lib/b.dart',
      '+++ b/lib/b.dart',
      '@@ -0,0 +1 @@',
      '+final b = 2;',
      '',
    ].join('\n'),
    { maxFiles: 1 },
  );

  assert.equal(parsed.partial, true);
  assert.ok(parsed.partialReasons.length > 0);
});

test('marks analysis partial when the diff byte limit is exceeded', () => {
  const diff = 'diff --git a/lib/a.dart b/lib/a.dart\n+large\n';
  const parsed = parseDiff(diff, { maxDiffBytes: 4 });

  assert.equal(parsed.partial, true);
  assert.ok(parsed.partialReasons.length > 0);
});
