# Demo and acceptance checklist

## Prepare a demo repository

Use a private or disposable Bitbucket Cloud repository containing a small Flutter app and tests. Do not commit real credentials. Make a separate branch for each scenario below.

## Pull request scenarios

1. A clean Dart change with a mounted guard after `await` passes.
2. A changed State class that adds a controller but omits `dispose()` fails with R02.
3. A Stream/Future started directly from `build` is reported by R03.
4. An unfiltered Firestore collection read is reported by R04; a filtered or limited query is clean.
5. A deprecated API is reported by R05.
6. More added `lib/` Dart lines than the configured threshold without a test change is reported by R06.
7. A fake private key marker or service-account private key in a test branch is reported by R07; remove it immediately after testing.
8. A supported read-modify-write sequence is reported by R08; an atomic increment is clean.
9. A non-Dart change passes without Dart findings.
10. A pull request with more than 50 changed files, over-limit diff/source, or an inaccessible changed Dart source is marked incomplete and blocked.
11. A rename, delete, binary change, and CRLF diff are handled without assigning false Dart findings.

## Workspace setup

1. Deploy the app to development and install it in the demo workspace.
2. Enable the workspace's custom merge checks feature.
3. Configure Flutter PR Guardian as required to test blocking behavior, and as informational to test non-blocking configuration.
4. Open a pull request and verify the check result and right-side card.
5. Open **Repository settings → Forge Apps → Flutter PR Guardian**, change a rule or threshold, save, then rerun analysis.
6. Repeat installation from the README using a second Atlassian account to validate the documented install flow.

The repository's automated fixtures cover six positive/negative samples per rule. The broader open-source false-positive study, live Bitbucket end-to-end runs, second-account install, and production-scale performance measurement remain manual acceptance tasks and must be recorded before release.
