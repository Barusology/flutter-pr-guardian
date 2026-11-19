export function getMergeCheckResponse(analysis) {
  if (analysis.partial) {
    const reasons = (analysis.partialReasons ?? []).slice(0, 3).join(' ');
    const detail = reasons ? ` ${reasons}` : '';
    return {
      success: false,
      message: `Analysis incomplete; merging is blocked until every changed Dart file can be checked.${detail}`.slice(
        0,
        1000,
      ),
    };
  }

  if (analysis.verdict === 'FAIL') {
    const findingCount = analysis.findings?.length ?? 0;
    return {
      success: false,
      message: `Analysis found ${findingCount} finding${findingCount === 1 ? '' : 's'} that require attention before merging.`,
    };
  }

  const findingCount = analysis.findings?.length ?? 0;
  return {
    success: true,
    message:
      findingCount === 0
        ? 'Flutter PR Guardian found no blocking issues.'
        : `Analysis completed with ${findingCount} advisory finding${findingCount === 1 ? '' : 's'}.`,
  };
}
