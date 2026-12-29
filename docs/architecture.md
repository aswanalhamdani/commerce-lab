# Commerce Lab | Rule architecture and control flows

[Overview](../README.md) · [Verification](verification.md)

| Layer | File | Role |
| --- | --- | --- |
| Presentation | `index.html` | Static browser shell and responsive CSS |
| Interaction | `ui.js` | Hash routing, inputs, temporary state, event handlers and rendering |
| Domain | `engine.js` | Fictional parts, compatibility, versioned inventory, audit, cart action and worker transitions |
| Verification | `test.js` | Deterministic domain tests via built-in Node test runner |
| Delivery | `.github/workflows/verify.yml` | Proposed syntax checks and coverage gate on Node 22 and 24; no deployment |

```mermaid
flowchart LR
    Browser["Browser route and controls"] --> State["Local UI state"]
    State --> Rules["Domain rule functions"]
    Rules --> Result["Decision and reason / next state"]
    Result --> Render["UI rendering"]
    Render --> Browser
    Tests["Node.js tests"] --> Rules
```

Domain rules contain no network requests or DOM reads. Browser experiment state is not persisted; switching routes resets the scenario. Tests import only the rule module.

## 1. Fitment and cart action

```mermaid
flowchart TD
    P["Product + selected vehicle"] --> U{"Explicit universal?"}
    U -->|Yes| Universal["Universal"]
    U -->|No| R{"Application rule present?"}
    R -->|No| Unknown["Unknown"]
    R -->|Yes| Eval["Evaluate inclusive year and qualifiers"]
    Eval -->|Definite complete match| Fit["Fits"]
    Eval -->|Possible match lacks qualifier| Unknown
    Eval -->|No possible match| Mismatch["Mismatch"]
    Universal --> Avail{"Variant available?"}
    Fit --> Avail
    Unknown --> Avail
    Mismatch --> Avail
    Avail -->|No| Sold["Sold out"]
    Avail -->|Yes| Cart["Add, verify fitment or choose another"]
```

A definite complete rule wins over a partial rule. Unknown is separate from mismatch and universal. Availability and compatibility are separate gates. This is a local demo, not a Shopify API or server-side checkout extension.

## 2. Inventory synchronization

```mermaid
flowchart TD
    A["Absolute location snapshot"] --> Valid{"Known site and valid integer fields?"}
    Valid -->|No| Invalid["Invalid; preserve state"]
    Valid -->|Yes| V{"Compare with location version"}
    V -->|Older| Stale["Stale; preserve state"]
    V -->|Same version, equal stock| Replay["Replay; preserve state"]
    V -->|Same version, different stock| Conflict["Conflict; preserve state"]
    V -->|Newer or first| Apply["Replace location snapshot"]
    Apply --> Reserve["Available = max(0, stock − reserve)"]
```

Versions advance independently per location. A new site can begin at version zero. The sample uses a two-unit reserve unless specified. Absolute snapshots replace rather than accumulate. A valid update need not mutate prior state.

## 3. Catalog and automation

**Catalog:** Parse an array → normalize SKU → validate required title, positive finite price, integer stock and explicit scope → detect missing/conflicting fitment → flag every duplicate row. The demo reports errors; it does not import or write records.

```mermaid
stateDiagram-v2
    [*] --> Queued
    Queued --> Review: invalid input
    Queued --> Done: successful attempt
    Queued --> Retry: transient failure
    Retry --> Done: successful retry
    Retry --> Retry: failure before limit
    Retry --> Review: third failed attempt
    Done --> [*]
    Review --> [*]
```

The worker uses deterministic failure counts and in-memory status; terminal Done and Review jobs do not receive new attempts. It has no durable queue, concurrent workers, scheduling or external transactions.

## 4. From demo to production (not implemented)

| Control | Requirement |
| --- | --- |
| Vehicle eligibility | Manufacturer-validated application rules and server-side enforcement |
| Inventory | Durable per-location versions, atomic compare-and-set, reservation and deduplicated authenticated events |
| PIM quality | Typed schemas, governed IDs, authoritative attributes, preview and exception handling |
| Checkout | Authenticated pricing, stock and fitment checks on the server |
| Automation | Persistent job identity/state, atomic transitions, backoff, dead-letter queue, review and observability |

No employer information or client records are required for the examples.
