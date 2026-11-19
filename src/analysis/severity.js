const SEVERITY_ORDER = ['low', 'medium', 'high'];
const CONFIDENCE_ORDER = ['low', 'medium', 'high'];

export function evaluateVerdict(findings, config = {}) {
  const blockOnSeverity = config.blockOnSeverity ?? 'high';
  const minimumConfidence = config.minimumConfidence ?? 'medium';
  const blockSeverity = SEVERITY_ORDER.indexOf(blockOnSeverity);
  const requiredConfidence = CONFIDENCE_ORDER.indexOf(minimumConfidence);

  if (blockSeverity < 0 || requiredConfidence < 0) {
    throw new TypeError('Invalid severity or confidence threshold');
  }

  const blocking = findings.filter(
    (finding) =>
      SEVERITY_ORDER.indexOf(finding.severity) >= blockSeverity &&
      CONFIDENCE_ORDER.indexOf(finding.confidence) >= requiredConfidence,
  );

  return {
    verdict: blocking.length > 0 ? 'FAIL' : findings.length > 0 ? 'WARN' : 'PASS',
    blockingCount: blocking.length,
  };
}
