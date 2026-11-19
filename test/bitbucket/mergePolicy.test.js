import assert from 'node:assert/strict';
import test from 'node:test';
import { getMergeCheckResponse } from '../../src/bitbucket/mergePolicy.js';

test('blocks incomplete analyses and includes a reason', () => {
  const result = getMergeCheckResponse({
    partial: true,
    partialReasons: ['Source content was unavailable for lib/example.dart.'],
    verdict: 'PASS',
    findings: [],
  });

  assert.equal(result.success, false);
  assert.match(result.message, /incomplete/i);
  assert.match(result.message, /lib\/example\.dart/);
});

test('blocks analyses with a failing verdict', () => {
  const result = getMergeCheckResponse({
    partial: false,
    verdict: 'FAIL',
    findings: [{ ruleId: 'R01' }, { ruleId: 'R02' }],
  });

  assert.equal(result.success, false);
  assert.match(result.message, /2 findings/);
});

test('allows complete analyses without a failing verdict', () => {
  const result = getMergeCheckResponse({
    partial: false,
    verdict: 'WARN',
    findings: [{ ruleId: 'R05' }],
  });

  assert.equal(result.success, true);
  assert.match(result.message, /1 advisory finding/);
});
