# Analysis rules

Rules inspect the changed Dart files in a pull request. They are deterministic heuristics, not a Dart analyzer or a replacement for tests. Each finding includes a rule ID, severity, confidence, location, explanation, and suggested fix.

| Rule | Detects | Typical severity |
| --- | --- | --- |
| R01 | UI context or state use after `await` without a mounted guard | High |
| R02 | State-owned controllers, subscriptions, timers, or similar resources not disposed/cancelled/closed | High |
| R03 | Stream or Future work created directly during `build` instead of being retained | Medium |
| R04 | Unbounded Firestore collection reads without a filter or limit | Medium |
| R05 | Selected deprecated Flutter APIs, including common widget replacements | Medium |
| R06 | At least the configured number of added `lib/**/*.dart` lines without a changed Dart test | Low |
| R07 | Private-key material, service-account private keys, and common secret-bearing file names | High |
| R08 | Non-atomic read-modify-write patterns in supported data-update idioms | Medium |

Generated files and `generated` directories are excluded by default. Repository settings can disable individual rules, change severity and confidence thresholds, adjust the R06 line threshold, or add glob-style ignored paths.

## Merge behavior

- Findings meeting the configured severity and confidence thresholds fail the merge check.
- Other findings are advisory.
- Incomplete analysis fails the merge check. This includes unavailable changed Dart source and diff/file/source limits; the pull request card reports the reason.
- Non-Dart pull requests pass without Dart findings.

## False positives and coverage

Static patterns cannot understand every Dart control-flow or project-specific API. Review findings in context. Before broad rollout, run the rules locally against representative Flutter repositories, record false positives, and tune repository thresholds and ignore patterns. Do not copy third-party source into this repository.
