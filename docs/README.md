# Flutter PR Guardian developer notes

Flutter PR Guardian is a Forge app installed into Bitbucket Cloud. The pure analysis implementation lives under `src/analysis` and has no Forge imports. The Bitbucket REST client, Forge KVS, resolver handlers, merge check, and UI Kit pages are outside that directory.

## Repository structure

- `src/analysis/`: unified diff parsing, Dart context extraction, eight rules, and verdict evaluation.
- `src/bitbucket/`: Bitbucket REST reads and merge-check orchestration.
- `src/storage/`: repository configuration and cached pull-request results in Forge KVS.
- `src/frontend/`: UI Kit pull-request card and repository settings page.
- `test/analysis/` and `test/fixtures/`: unit tests and expected rule findings.
- `test/bitbucket/`: merge-check policy tests.

## Build and verification

Run `npm test`, `npm run lint`, and `forge lint` from the app root. Deployment and installation steps are in the [root README](../README.md).

## API references

- [Bitbucket custom merge check module](https://developer.atlassian.com/platform/forge/manifest-reference/modules/bitbucket-merge-check/)
- [Bitbucket repository pull request card](https://developer.atlassian.com/platform/forge/manifest-reference/modules/bitbucket-repository-pull-request-card/)
- [Bitbucket repository settings menu page](https://developer.atlassian.com/platform/forge/manifest-reference/modules/bitbucket-repository-settings-menu-page/)
- [Forge requestBitbucket API](https://developer.atlassian.com/platform/forge/apis-reference/fetch-api-product.requestbitbucket/)
- [Bitbucket pull request REST API](https://developer.atlassian.com/cloud/bitbucket/rest/api-group-pullrequests/)
- [Bitbucket source REST API](https://developer.atlassian.com/cloud/bitbucket/rest/api-group-source/)
- [Bitbucket repository permission REST API](https://developer.atlassian.com/cloud/bitbucket/rest/api-group-repositories/)
- [Forge Key-Value Store](https://developer.atlassian.com/platform/forge/storage-reference/kvs/)
