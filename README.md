# Flutter PR Guardian

Flutter PR Guardian is a Forge app for Bitbucket Cloud. It analyzes changed Dart pull requests, reports deterministic findings in a pull request card, and provides a configurable custom merge check.

The app does not run Flutter, Dart, device, or widget tests. It statically inspects pull-request diffs and source files.

## Requirements

- Node.js supported by the Forge CLI.
- Atlassian Forge CLI logged in to the developer account that owns this app.
- A Bitbucket Cloud workspace where the app can be installed.
- The workspace must enable Bitbucket custom merge checks before an administrator can require the check.

## Development

```powershell
npm install
npm test
npm run lint
forge lint
```

Deploy to the development environment from this directory:

```powershell
forge deploy --non-interactive --environment development
```

Install the deployed app into a Bitbucket workspace:

```powershell
forge install --non-interactive --site https://bitbucket.org/<workspace-slug> --product bitbucket --environment development
```

After installation, enable the custom merge check in Bitbucket workspace settings. Then configure **Flutter PR Guardian** as required or informational at the workspace, project, or repository level. The check runs on code pushes to an open pull request.

Repository-specific rules and thresholds are managed from **Repository settings → Forge Apps → Flutter PR Guardian**. Only Bitbucket repository administrators can save settings. The pull request card shows the latest analysis and can start a fresh run.

## Behavior and limits

- The app checks at most 50 changed files, 500 added Dart lines per file, and 512 KiB of diff/source per analysis by default.
- An analysis that exceeds a limit or cannot fetch a changed Dart source file is marked partial and fails the merge check. This prevents a required check from passing without examining all changed Dart files.
- The default rules block high-severity findings at medium-or-higher confidence. Lower-severity findings remain advisory unless settings change the threshold.
- Forge function runtime and KVS quotas apply. The selected Forge runtime limit was checked during development; recheck current Forge quotas before changing the limits.
- `asApp()` is used for Bitbucket REST reads; the manifest declares only the pull-request, repository-read, and app-storage scopes required for these functions.

See [docs/RULES.md](./docs/RULES.md) for rule behavior and [docs/DEMO.md](./docs/DEMO.md) for an end-to-end checklist.
