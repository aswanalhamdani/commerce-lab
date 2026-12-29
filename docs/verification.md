# Commerce Lab | Reproducible verification evidence

[Overview](../README.md) · [Architecture](architecture.md) · [CI history](https://github.com/aswanalhamdani/commerce-lab/actions)

## Candidate verification — December 28, 2026 (Eastern)

Executed locally with Node.js v24.24.0 on Linux x64. Baseline repository commit: [d791484](https://github.com/aswanalhamdani/commerce-lab/commit/d7914841ca950f177cfae010aaeee8a6431978ba). The domain rules and browser source are unchanged.

| Domain checks | Baseline | Candidate |
| --- | ---: | ---: |
| Node test cases passed | 6/6 | **18/18** |
| Line coverage | 100.00% | 100.00% |
| Branch coverage | 98.75% | **100.00%** |
| Function coverage | 100.00% | 100.00% |

Coverage applies only to `engine.js` as exercised by `test.js`. It does not cover browser rendering, external platform APIs or production integration.

## Requirement-to-evidence matrix

| Control | Direct test scenarios | Result |
| --- | --- | --- |
| Fitment | Inclusive bounds, missing year/engine/cab, mismatch with known wrong model, explicit universal, definitive match over partial | Pass |
| Inventory | Independent site revisions, first version zero, absolute replacement, zero clamp, stale/replay/conflict rejection, invalid site/version/count/reserve | Pass |
| Catalog | Named field failures, malformed array, missing/conflicting eligibility, every member of normalized duplicate set | Pass |
| Availability | Sellable confirmed fit, unknown mapping, mismatch, sold-out confirmed match | Pass |
| Job workflow | Immediate invalid review, bounded retry, preserved Done and Review statuses | Pass |

## Reproduce

```sh
node --version
node --check engine.js
node --check ui.js
node --test --experimental-test-coverage --test-coverage-include=engine.js --test-coverage-lines=95 --test-coverage-branches=90 --test-coverage-functions=95 test.js
```

All commands passed on Node 24 in the local candidate review. The proposed GitHub Actions workflow runs the same syntax and coverage checks on Node 22 and 24 and retains test result logs. No workflow runs existed in the repository at baseline. The new CI matrix must run after approval to publish; Node 22 and the browser UI were not independently exercised in this local review.

Tests use sample data and deterministic transitions. They establish the displayed domain behavior but do not establish production throughput, fault tolerance, security, accessibility conformance or integration reliability. See [architecture](architecture.md) for deployment prerequisites.
