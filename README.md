# Commerce Lab — Ecommerce engineering experiments

Original project by Aswan Alhamdani — [AswanAlhamdani.com](https://aswanalhamdani.com/) · [ORCID iD](https://orcid.org/0009-0004-0637-9135)

[![DOI 10.5281/zenodo.25810259](https://zenodo.org/badge/DOI/10.5281/zenodo.25810259.svg)](https://doi.org/10.5281/zenodo.25810259)

**Aswan Alhamdani · Ecommerce Technology & Engineering Leadership**

[Professional portfolio](https://aswanalhamdani.com/) · [Shift Parts transaction architecture](https://github.com/aswanalhamdani/shift-parts) · [Engineering checks](https://github.com/aswanalhamdani/commerce-lab/actions)

Five interactive, dependency-free browser experiments that demonstrate practical commerce engineering controls. Each focuses on a failure mode encountered when catalog data, vehicle eligibility, platform availability, warehouse state or job execution is incomplete.

**Independent portfolio demonstrations only.** All products, vehicles, events and jobs are fictional. The application makes no requests to a merchant, Shopify, an ERP or an employer system. All state is local to the page.

![Commerce Lab vehicle compatibility preview](preview.png)

## Review the five experiments

| Experiment | Business problem | Demonstrated behavior |
| --- | --- | --- |
| **Vehicle fitment engine** | Incomplete application data can incorrectly imply compatibility. | Inclusive year ranges, known mismatches, missing year/engine/cab stays unknown, explicit universal handling. |
| **ERP inventory sync** | Late snapshots and duplicates can inflate stock. | Per-location versions, stale/conflicting event rejection, replay suppression, reserved-stock clamp. |
| **Product data validator** | Invalid or ambiguous data can pass into a storefront. | Normalized SKU identity; every duplicate row flagged; price, stock and explicit fitment-scope validation. |
| **Shopify compatibility checker** | Availability alone does not establish fitment. | Shares compatibility rules and evaluates availability separately; blocks add action when sold out, unknown or incompatible. |
| **Automation dashboard** | Invalid jobs and repeated execution can cause operations errors. | Deterministic queued/retry/done/review transitions; bounded retries and preservation of terminal state. |

For a closer look at the retry problem, see [how to recover an order after a lost acknowledgment](https://aswanalhamdani.com/notes/integration). The example explains when a second submission could create a duplicate shipment.

## Architecture

```mermaid
flowchart LR
    User["Browser interaction"] --> UI["ui.js<br/>route + render + state"]
    UI --> Fit["fit()"]
    UI --> Inv["inventory()"]
    UI --> Audit["audit()"]
    UI --> Check["compatibility()"]
    UI --> Jobs["advance()"]
    Check --> Fit
    Fit --> Fixtures["Fictional vehicle / SKU rules"]
    Audit --> Fixtures
    Fit --> UI
    Inv --> UI
    Audit --> UI
    Check --> UI
    Jobs --> UI
```

The rules in [engine.js](engine.js) do not read the DOM or connect to external systems; [ui.js](ui.js) supplies in-memory state and renders decisions. Switching experiments resets the scenario. The [architecture guide](docs/architecture.md) explains the control flows, invariants and production boundaries.

## Run locally in under one minute

Download or clone the repository. Open `index.html` directly or serve it:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://127.0.0.1:8000/. No npm install, account, API key or live connection is needed.

| Try this | Expected result in the sample |
| --- | --- |
| Fitment: on the default Atlas, choose Crew, then Regular. | Cab rail goes from unknown to confirmed to incompatible. |
| Inventory: Receive east, Sell east, Late east, then Sell east again. | Three units remain available; late/replayed messages cannot inflate stock. |
| Catalog: Remove the final duplicate, correct the negative price and remove the unmapped filter. Validate. | All four remaining rows pass. |
| Shopify: Choose cab rail, select Crew, then mark availability Sold out. | Confirmed fit remains; purchase action becomes Sold out. |
| Automation: Run three batches. | Three complete; invalid record and exhausted retry go to review. |

## Verification and operating evidence

Run with Node.js 22 or 24 (the original code also supports Node 20; the proposed CI targets Node 22 and 24):

```sh
node --check engine.js
node --check ui.js
node --test --experimental-test-coverage --test-coverage-include=engine.js test.js
```

- [Test suite](test.js): rule boundaries, data integrity, independent revisions, availability and terminal-job transitions.
- [CI workflow](.github/workflows/verify.yml): syntax checks, unit suite and coverage gate; produces test logs and a job summary.
- [Verification report](docs/verification.md): fresh local evidence, exact scope and test limitations.

Coverage concerns the rule module only; browser UI is not covered by these unit tests. The simulation is not a live Shopify integration or production reliability certification.

## Production boundary

A real implementation requires manufacturer-verified fitment, transactional stock reservation, durable versioned state, authenticated events, server-side validation, persistent idempotency keys, backoff, operational monitoring and reconciliation.

**See also:** [Shift Parts](https://github.com/aswanalhamdani/shift-parts) for order-to-ERP controls and a more complete transaction simulation.

## License

Original code and documentation are covered by the [Aswan Alhamdani Visible Attribution License 1.0](LICENSE). Keep the linked credit visible in modified and hosted versions.
