import React, { useCallback, useEffect, useState } from 'react';
import ForgeReconciler, {
  Button,
  Heading,
  Inline,
  SectionMessage,
  Spinner,
  Stack,
  Text,
} from '@forge/react';
import { invoke } from '@forge/bridge';
import { getLicenseState } from './license';

function Card() {
  const [analysis, setAnalysis] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [licenseState, setLicenseState] = useState(null);

  const loadAnalysis = useCallback(async (refresh = false) => {
    setLoading(true);
    setError('');
    try {
      setAnalysis(await invoke('getPullRequestAnalysis', { refresh }));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to load the analysis.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    getLicenseState()
      .then((state) => {
        if (cancelled) return;
        setLicenseState(state);
        setLoading(state.licensed);
        if (state.licensed) loadAnalysis();
      })
      .catch((requestError) => {
        if (cancelled) return;
        setError(requestError instanceof Error ? requestError.message : 'Unable to verify the app license.');
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [loadAnalysis]);

  if (loading && !analysis) {
    return <Spinner />;
  }

  if (licenseState?.licensed === false) {
    return (
      <SectionMessage appearance="warning" title="License required">
        <Text>Flutter PR Guardian is not active because this installation does not have a valid Marketplace license.</Text>
      </SectionMessage>
    );
  }

  if (error && !analysis) {
    return (
      <Stack space="space.100">
        <SectionMessage appearance="error" title="Analysis unavailable">
          <Text>{error}</Text>
        </SectionMessage>
        <Button text="Retry" onClick={() => loadAnalysis()} />
      </Stack>
    );
  }

  const blockedForPartial = analysis?.partial === true;
  const appearance = blockedForPartial || analysis?.verdict === 'FAIL' ? 'error' : 'info';
  const title = blockedForPartial ? 'Analysis incomplete — merge blocked' : `Analysis ${analysis?.verdict ?? 'unavailable'}`;

  return (
    <Stack space="space.150">
      {error ? (
        <SectionMessage appearance="error" title="Refresh failed">
          <Text>{error}</Text>
        </SectionMessage>
      ) : null}
      <SectionMessage appearance={appearance} title={title}>
        <Stack space="space.100">
          <Text>
            {analysis?.counts?.high ?? 0} high, {analysis?.counts?.medium ?? 0} medium,{' '}
            {analysis?.counts?.low ?? 0} low findings
          </Text>
          {analysis?.partialReasons?.map((reason) => (
            <Text key={reason}>{reason}</Text>
          ))}
          {analysis?.noDartChanges ? <Text>No Dart changes were found in this pull request.</Text> : null}
        </Stack>
      </SectionMessage>
      {analysis?.findings?.slice(0, 10).map((finding, index) => (
        <Stack key={`${finding.ruleId}-${finding.file}-${finding.line}-${index}`} space="space.050">
          <Heading size="small">
            {finding.ruleId}: {finding.title}
          </Heading>
          <Text>
            {finding.file ?? 'Pull request'}
            {finding.line ? `:${finding.line}` : ''} — {finding.why}
          </Text>
          <Text>Suggested fix: {finding.fix}</Text>
        </Stack>
      ))}
      {(analysis?.omittedCount ?? 0) > 0 ? (
        <Text>{analysis.omittedCount} additional findings are omitted from this card.</Text>
      ) : null}
      <Inline space="space.100" alignBlock="center">
        <Button text={loading ? 'Analyzing…' : 'Reanalyze'} disabled={loading} onClick={() => loadAnalysis(true)} />
        {analysis?.analyzedAt ? <Text>Updated {new Date(analysis.analyzedAt).toLocaleString()}</Text> : null}
      </Inline>
    </Stack>
  );
}

ForgeReconciler.render(<Card />);
