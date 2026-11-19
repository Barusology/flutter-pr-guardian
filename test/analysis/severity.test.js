import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateVerdict } from '../../src/analysis/severity.js';

const finding = (severity, confidence) => ({ severity, confidence });

test('fails only when severity and confidence meet the configured thresholds', () => {
  assert.equal(
    evaluateVerdict([finding('high', 'medium')], {
      blockOnSeverity: 'high',
      minimumConfidence: 'medium',
    }).verdict,
    'FAIL',
  );
  assert.equal(
    evaluateVerdict([finding('high', 'low')], {
      blockOnSeverity: 'high',
      minimumConfidence: 'medium',
    }).verdict,
    'WARN',
  );
});

test('warns for non-blocking findings and passes when there are no findings', () => {
  assert.equal(
    evaluateVerdict([finding('low', 'high')], {
      blockOnSeverity: 'high',
      minimumConfidence: 'medium',
    }).verdict,
    'WARN',
  );
  assert.equal(
    evaluateVerdict([], {
      blockOnSeverity: 'high',
      minimumConfidence: 'medium',
    }).verdict,
    'PASS',
  );
});
