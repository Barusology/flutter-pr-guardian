import { makeFinding } from './shared.js';

function lineForPattern(lines, pattern) {
  const index = lines.findIndex((line) => pattern.test(line.text));
  return index < 0 ? null : lines[index].line;
}

function isSensitivePath(path) {
  const normalized = path.toLowerCase();
  const name = normalized.split('/').at(-1);
  if (/^(?:google-services\.json|googleservice-info\.plist)$/.test(name)) return false;
  return (
    /^\.env(?:\..+)?$/.test(name) ||
    /\.(?:jks|keystore)$/.test(name) ||
    name === 'key.properties'
  );
}

export function analyze({ files = [] }) {
  const findings = [];

  for (const file of files) {
    if (file.status === 'deleted' || file.isBinary) continue;
    const lines = file.addedLines ?? [];
    const addedText = lines.map(({ text }) => text).join('\n');
    const path = file.path ?? '';
    let line = null;
    let title = null;
    let why = null;

    if (isSensitivePath(path)) {
      title = 'Sensitive file added to the pull request';
      why = 'This file commonly contains credentials or signing material and should not be committed.';
    } else {
      const privateKey = /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/;
      const serviceAccount =
        /"type"\s*:\s*"service_account"/.test(addedText) &&
        /"private_key"\s*:/.test(addedText);

      if (privateKey.test(addedText)) {
        title = 'Private key material in diff';
        why = 'Private keys committed to source control can be copied and used to impersonate the key owner.';
        line = lineForPattern(lines, privateKey);
      } else if (serviceAccount) {
        title = 'Service account private key in diff';
        why = 'A service account private key grants access to the associated Google Cloud identity.';
        line = lineForPattern(lines, /"private_key"\s*:/);
      }
    }

    if (!title) continue;
    findings.push(
      makeFinding(
        'R07',
        'high',
        'high',
        path,
        line,
        title,
        why,
        'Remove the file or credential from the pull request, revoke and rotate exposed credentials, and use a managed secret store.',
      ),
    );
  }

  return findings;
}
