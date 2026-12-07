import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Checkbox,
  CheckboxGroup,
  Form,
  FormSection,
  Heading,
  Label,
  RadioGroup,
  SectionMessage,
  Spinner,
  Stack,
  Text,
  TextArea,
  Textfield,
} from '@forge/react';
import { invoke } from '@forge/bridge';
import { getLicenseState } from './license';

const RULES = [
  ['R01', 'Widget context used after await'],
  ['R02', 'Undisposed State resource'],
  ['R03', 'Stream or Future created in build'],
  ['R04', 'Unbounded Firestore query'],
  ['R05', 'Deprecated Flutter API'],
  ['R06', 'Dart changes without tests'],
  ['R07', 'Credential or secret in diff'],
  ['R08', 'Read-modify-write race'],
];

function Settings() {
  const [config, setConfig] = useState(null);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [licenseState, setLicenseState] = useState(null);

  useEffect(() => {
    getLicenseState()
      .then((state) => {
        setLicenseState(state);
        if (state.licensed) {
          return invoke('getRepositoryConfig').then(setConfig);
        }
        return undefined;
      })
      .catch((requestError) => {
        setError(requestError instanceof Error ? requestError.message : 'Unable to load repository settings.');
      });
  }, []);

  const save = async (formData) => {
    setSaved(false);
    setError('');
    const enabledSelection = Array.isArray(formData.enabledRules) ? formData.enabledRules : [];
    const ignorePaths = String(formData.ignorePaths ?? '')
      .split(/\r?\n/)
      .map((pattern) => pattern.trim())
      .filter(Boolean);

    try {
      const updated = await invoke('saveRepositoryConfig', {
        enabledRules: Object.fromEntries(RULES.map(([ruleId]) => [ruleId, enabledSelection.includes(ruleId)])),
        blockOnSeverity: formData.blockOnSeverity,
        minimumConfidence: formData.minimumConfidence,
        noTestsAddedLinesThreshold: Number(formData.noTestsAddedLinesThreshold),
        ignorePaths,
      });
      setConfig(updated);
      setSaved(true);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to save repository settings.');
    }
  };

  if (!config && !error) {
    return <Spinner />;
  }

  if (licenseState?.licensed === false) {
    return (
      <SectionMessage appearance="warning" title="License required">
        <Text>Flutter PR Guardian settings are unavailable because this installation does not have a valid Marketplace license.</Text>
      </SectionMessage>
    );
  }

  if (!config) {
    return (
      <SectionMessage appearance="error" title="Settings unavailable">
        <Text>{error}</Text>
      </SectionMessage>
    );
  }

  return (
    <Stack space="space.200">
      <Heading size="large">Flutter PR Guardian settings</Heading>
      <Text>Choose which deterministic checks run and when findings should block a merge.</Text>
      {error ? (
        <SectionMessage appearance="error" title="Could not save settings">
          <Text>{error}</Text>
        </SectionMessage>
      ) : null}
      {saved ? (
        <SectionMessage appearance="confirmation" title="Settings saved">
          <Text>New settings apply to the next pull request analysis.</Text>
        </SectionMessage>
      ) : null}
      <Form onSubmit={save} submitButtonText="Save settings" submitButtonAppearance="primary">
        <FormSection>
          <Label labelFor="enabledRules">Enabled rules</Label>
          <CheckboxGroup
            name="enabledRules"
            options={RULES.map(([ruleId, label]) => ({ label: `${ruleId}: ${label}`, value: ruleId }))}
            defaultValue={RULES.filter(([ruleId]) => config.enabledRules[ruleId]).map(([ruleId]) => ruleId)}
          />
        </FormSection>
        <FormSection>
          <Label labelFor="blockOnSeverity">Block on severity</Label>
          <Text>Findings at this severity or higher can fail the required merge check.</Text>
          <RadioGroup
            name="blockOnSeverity"
            options={['high', 'medium', 'low'].map((level) => ({
              name: 'blockOnSeverity',
              label: level[0].toUpperCase() + level.slice(1),
              value: level,
            }))}
            defaultValue={config.blockOnSeverity}
          />
          <Label labelFor="minimumConfidence">Minimum confidence</Label>
          <Text>Lower-confidence findings are advisory and do not block merges.</Text>
          <RadioGroup
            name="minimumConfidence"
            options={['high', 'medium', 'low'].map((level) => ({
              name: 'minimumConfidence',
              label: level[0].toUpperCase() + level.slice(1),
              value: level,
            }))}
            defaultValue={config.minimumConfidence}
          />
          <Textfield
            name="noTestsAddedLinesThreshold"
            label="R06 changed-line threshold"
            type="number"
            defaultValue={config.noTestsAddedLinesThreshold}
            description="Number of added Dart lines under lib/ that trigger a missing-tests finding (0–500)."
          />
          <TextArea
            name="ignorePaths"
            label="Ignored path patterns"
            defaultValue={config.ignorePaths.join('\n')}
            description="One glob pattern per line. Generated Dart files are ignored by default."
            isMonospaced
          />
        </FormSection>
      </Form>
    </Stack>
  );
}

ForgeReconciler.render(<Settings />);
