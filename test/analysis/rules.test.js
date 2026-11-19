import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const here = path.dirname(fileURLToPath(import.meta.url));
const fixtureRoot = path.join(here, '..', 'fixtures');
const ruleIds = ['R01', 'R02', 'R03', 'R04', 'R05', 'R06', 'R07', 'R08'];

function makeFile(filePath, source) {
  const lines = source.replace(/\r?\n$/, '').split(/\r?\n/);
  return {
    path: filePath,
    status: 'modified',
    isBinary: false,
    source,
    changedLines: lines.map((_, index) => index + 1),
    addedLines: lines.map((text, index) => ({ line: index + 1, text })),
  };
}

for (const ruleId of ruleIds) {
  const ruleDirectory = path.join(fixtureRoot, ruleId);
  const expected = JSON.parse(readFileSync(path.join(ruleDirectory, 'expected-findings.json'), 'utf8'));

  for (const fixtureName of readdirSync(ruleDirectory).filter((name) => name.endsWith('.dart'))) {
    const fixture = expected[fixtureName];
    test(`${ruleId}: ${fixtureName}`, async () => {
      const source = readFileSync(path.join(ruleDirectory, fixtureName), 'utf8');
      const file = makeFile(fixture.path ?? `lib/${fixtureName}`, source);
      const files = [file, ...(fixture.extraFiles ?? []).map((extra) => makeFile(extra.path, extra.source))];
      const ruleModule = await import(`../../src/analysis/rules/${ruleId}_${fixture.module}.js`);
      const findings = ruleModule.analyze({ files, config: fixture.config ?? {} });

      assert.deepEqual(
        findings.map(({ ruleId: id, file: findingFile, line }) => ({ ruleId: id, file: findingFile, line })),
        (fixture.findings ?? []).map((finding) => ({
          ruleId,
          file: Object.hasOwn(finding, 'file') ? finding.file : file.path,
          line: finding.line ?? null,
        })),
      );
    });
  }
}
