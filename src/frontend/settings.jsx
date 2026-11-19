import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Checkbox,
  CheckboxGroup,
  Form,
  FormSection,
  Heading,
  Radio,
  RadioGroup,
  SectionMessage,
  Spinner,
  Stack,
  Text,
  TextArea,
  Textfield,
} from '@forge/react';
import { invoke } from '@forge/bridge';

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

  useEffect(() => {
    invoke('getRepositoryConfig')
      .then(setConfig)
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
          <CheckboxGroup name="enabledRules" label="Enabled rules">
            {RULES.map(([ruleId, label]) => (
              <Checkbox
                key={ruleId}
                label={`${ruleId}: ${label}`}
                value={ruleId}
                defaultChecked={config.enabledRules[ruleId]}
              />
            ))}
          </CheckboxGroup>
        </FormSection>
        <FormSection>
          <RadioGroup
            name="blockOnSeverity"
            label="Block on severity"
            description="Findings at this severity or higher can fail the required merge check."
          >
            {['high', 'medium', 'low'].map((level) => (
              <Radio
                key={level}
                label={level[0].toUpperCase() + level.slice(1)}
                value={level}
                defaultChecked={config.blockOnSeverity === level}
              />
            ))}
          </RadioGroup>
          <RadioGroup
            name="minimumConfidence"
            label="Minimum confidence"
            description="Lower-confidence findings are advisory and do not block merges."
          >
            {['high', 'medium', 'low'].map((level) => (
              <Radio
                key={level}
                label={level[0].toUpperCase() + level.slice(1)}
                value={level}
                defaultChecked={config.minimumConfidence === level}
              />
            ))}
          </RadioGroup>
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
