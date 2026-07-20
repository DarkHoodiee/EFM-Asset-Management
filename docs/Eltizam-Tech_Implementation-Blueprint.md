# Eltizam-Tech — Platform Implementation Blueprint

**Principal Engineer Assessment**
**Grounds:** all nine binding documents
**Date:** 19 July 2026

Arrived unnumbered this time — ADR-011 took. No collision to resolve before starting.

**One scope note:** several parts below ask for the same seven attributes across eleven runtimes or ten interfaces. Repeating identical answers eleven times isn't rigor, it's padding — so each part states the shared contract once, then a compact table for what genuinely differs. That's the same discipline Part 1 of the Runtime Architecture already used, carried through to the implementation layer.

## Part 1 — Repository Constitution

Extends the Software Foundation's tree with what "make it executable" actually needs — a real `contracts/` boundary and the folders a working engineering org requires day to day:

```
eltizam-tech/
├── contracts/            # the ten interfaces in Part 3 — pure definitions, zero dependencies, zero implementation
├── platform-core/         # implements contracts/ — {core/, ports/, adapters/} per runtime, unchanged from Software Foundation
├── domain-services/
├── modules/
├── metadata/              # the versioned Type/Workflow/Policy repository — itself under version control, not a database-only concept
├── sdk/                   # depends on contracts/ only — third-party code never sees platform-core internals
├── tooling/
├── experience/
├── tests/                 # cross-cutting contract and acceptance tests that don't belong to one package
├── docs/                  # this document series, versioned alongside code, not in a separate wiki
└── examples/              # reference Type definitions — the WorkOrder example in Part 4 lives here as the canonical starting point
```

**Dependency direction:** `contracts/` depends on nothing. `platform-core/` depends on `contracts/`. `domain-services/` and `modules/` depend on `contracts/` and platform-core's *public* interfaces, never its internals. `experience/` depends on domain-services/modules. `sdk/` depends on `contracts/` only. **Forbidden everywhere:** any import that skips a layer, any package outside `platform-core/*/adapters/` importing a concrete database or message-bus client directly.

## Part 2 — Runtime Contracts

**Shared baseline, all eleven runtimes, stated once:**
- *Thread safety:* every public interface is safe for concurrent calls across different Contexts; no runtime holds state scoped wider than one request except where the table below says otherwise.
- *Failure handling:* a structured, typed error — never an unhandled exception crossing the interface boundary, never a silent partial success.
- *Recovery:* stateless runtimes recover by restart; the three with real state recover from their system of record, never from memory alone.
- *Observability:* every call traced by the originating Command's Correlation ID (Part 7), plus latency/error-rate/saturation metrics — enforced as a CI-blocking convention (Part 8).

**What differs:**

| Runtime | Depends on | Consumes | Publishes | Extension point | Real internal state | Exception to baseline |
|---|---|---|---|---|---|---|
| Metadata | Nothing | — | `MetadataPublished` | None — this is kernel | The versioned snapshot cache | Cache invalidation is synchronous across replicas before a publish is acknowledged |
| Identity | Metadata | — | `ContextCreated` (audit) | External auth provider adapters | None | — |
| Policy & Rules | Metadata | — | `CommandRejected` (the denial itself is auditable, per EXA Part 7) | The sandboxed scripting layer | None | — |
| Object | Policy & Rules, Identity | — | `{Type}Created/Updated/Archived` | None — kernel-adjacent | None between requests | The only runtime with real ACID transaction semantics; failure means strict rollback, not "return an error and continue" |
| Event Bus | Object Runtime | Everything published | Republishes to subscribers | None | The log itself | Partitioned by Company — resolves the scaling risk the Runtime Architecture's own critical review flagged |
| Workflow | Metadata, Event Bus, Object (via its write path) | `{Type}Created`, configured triggers | `WorkflowInstanceTransitioned` | Custom transition guards, same sandbox | None — an Instance is itself a Business Object, stored by Object Runtime | — |
| Relationship | Object, Event Bus | `{Type}Created/Updated` | `RelationshipEstablished/Removed` | None | Depends on the still-open graph-vs-relational decision (Volume 0 §0.4) | The one runtime whose state model isn't fully decided yet |
| Projection | Event Bus | Everything relevant to a configured index | Nothing — a read view, never feeds back into the write path | Custom projection definitions per Type | The index itself | Explicitly disposable and rebuildable by design — the only runtime where destroying state is a supported operation |
| Scheduler | Workflow, Identity | Time, not events | `JobTriggered` (re-enters the normal Command pipeline like any actor) | Custom Job definitions | The job queue/schedule store | Every Job carries exactly one Company context — never multi-Company, ever |
| Integration | Identity, Object | Events configured for outbound delivery | Republishes externally, nothing new | This runtime *is* the extension point | The outbound retry queue | The only runtime accepting unauthenticated-until-verified inbound traffic — its security posture is stricter, not looser |
| AI | Metadata, Identity, Workflow, Object, Event Bus | Whatever a Type's AI Context Projection declares | `AIRecommendationIssued`, `AIActionExecuted` | Prompt Registry, Tool Registry — both metadata, so "extension" means authoring, not code | Conversation Memory, per Context | The only runtime whose external dependency (the model provider) sits outside the platform's own reliability guarantees — needs a defined degraded mode where Tier 1 unavailable ≠ platform down |

## Part 3 — Internal Platform APIs

**Shared policy, all ten interfaces:** owned by platform-core; versioned by the monolith's own semantic release version — a different, slower-moving axis than metadata's own versioning (Part 4); breaking changes require a major bump and a deprecation window; every method returns a typed `Result | Rejection` union, never throws across the boundary.

**One structural point that matters more than any single interface:** most code should depend on **`ICommandBus`** and **`IQueryBus`** only — not on the individual runtime interfaces below them, which mostly exist for runtimes to call each other. That keeps the Application/API layer (Software Foundation, Part 1) from ever needing to know eleven interfaces exist.

| Interface | Core methods | Notes |
|---|---|---|
| `ICommandBus` | `dispatch(command) -> Result \| Rejection` | The one entry point the Application layer actually calls |
| `IQueryBus` | `dispatch(query) -> Results` | Routes to `IObjectRuntime` for direct reads, `IProjectionRuntime` for search/aggregate reads |
| `IObjectRuntime` | `create`, `read`, `update(id, fields, expectedVersion, context)`, `archive` | `update` requires the caller's expected version — optimistic concurrency, not a blind overwrite |
| `IMetadataRuntime` | `resolveType(name, version?)`, `publish(definition)`, `getActiveSnapshot()` | — |
| `IPolicyRuntime` | `evaluate(command, context) -> Allow \| Deny(reason)` | — |
| `IWorkflowRuntime` | `instantiate(objectRef, definition, context)`, `transition(instanceRef, target, context)` | — |
| `IRelationshipRuntime` | `link(from, to, type, context)`, `traverse(objectRef, type?)` | — |
| `IProjectionRuntime` | `query(name, filter, context)`, `rebuild(name)` | An explicit rebuild operation exists on purpose — Projections are disposable, not just conceptually |
| `IEventBus` | `publish(event)`, `subscribe(pattern, handler)` | — |
| `IContextProvider` | `resolve(authToken) -> Context \| Unauthenticated`, `current()` | `current()` is the ambient accessor within a request scope, never passed manually through call chains |

## Part 4 — Metadata Schema

Illustrative, not a finalized schema language — that's a genuine implementation task this document can ground but not fully close:

```yaml
type: WorkOrder
version: 3
fields:
  - {name: title, type: string, required: true}
  - {name: category, type: enum, values: [corrective, preventive]}
  - {name: completionNotes, type: text, required: false}
envelope: {ownership: Company, effectiveDating: true, versioned: true}
workflow: WorkOrderWorkflow@2
relationships:
  - {type: TARGETS, target: Asset, required: true}
  - {type: ORIGINATES_FROM, target: ServiceRequest, required: false}
policies:
  - {action: create, rule: "actor.company == context.company"}
  - {action: "transition:SupervisorReview->Closed", rule: "actor.role == Supervisor"}
aiContext: {fields: [title, description], projection: embedding-v1}
```

- **Inheritance/Composition:** Types never inherit from each other — consistent with the Universal Object Model's composition ruling. A shared field group can be *included by reference* into multiple Types; that's composition, not a base-class relationship, and it avoids inheritance's usual fragility.
- **Dependencies:** a Type's Workflow/Policy/Relationship references are validated at publish time against the active snapshot (Software Foundation, Part 9's metadata-consistency gate) — a Type can't reference a Workflow that doesn't exist.
- **Publishing/Rollback:** publish creates a new immutable version; rollback means publishing the *previous* version's content as a new version — never a literal revert, for the same reason Objects are never mutated in place.

## Part 5 — Object Envelope

The final, concrete version of the Tier analysis from the Universal Object Model, Part 2:

| Field | Mutable? | Set by |
|---|---|---|
| Object ID, Type | Immutable | Object Runtime, at creation |
| Company | Immutable | Object Runtime, at creation — ownership transfer is a distinct, audited Command, never a field edit |
| Version | Increments each write, never edited directly | Object Runtime |
| Created / Created By | Immutable | Object Runtime, from Context, at creation |
| Modified / Modified By | Set on every write | Object Runtime, from Context |
| Effective Dates | Mutable via Command | Whichever Command targets them |
| Metadata Version | Immutable per version | Object Runtime — records which Type version validated this write |
| Extensions (Type-declared fields) | Mutable, per field's own rule | Whatever the Type schema declares |
| Relationships | Not stored on the envelope | Relationship Runtime, a separate store |
| Security Context | Not stored | Computed at access time, never persisted |
| Audit | Not stored | The Event stream, referenced, not contained |
| AI Context | Not stored | Derived on demand by the AI Context Builder |

## Part 6 — Command Pipeline

The established sequence, with what's new here — rollback, retries, idempotency:

**Rollback boundary:** only Persistence → Version → Event is one transactional unit inside Object Runtime. Everything before it (Auth, Context, Policy, Validation, Workflow pre-checks) either passes entirely or the pipeline never reaches Persistence. Everything after (Projection, Notification, AI, Audit) is *not* rolled back on failure — a fact is already true once the Event publishes; a downstream processing failure is retried, never undone.

**Retries:** downstream, idempotent stages (Projection, Notification, AI) retry with backoff automatically. The core write does not — a version conflict returns a `Rejection` to the *caller*, who decides whether to re-read and resubmit. Silently retrying a write risks double-applying it.

**Idempotency:** every Command should carry a client-supplied idempotency key. `IObjectRuntime.create` rejects a duplicate key within a defined window rather than creating a second Object — necessary the moment this pipeline is reachable over an unreliable network, which is always.

## Part 7 — Event Specification

| Field | Purpose |
|---|---|
| Event ID | Unique identity |
| Correlation ID | Ties every step from one originating Command together, for tracing |
| Causation ID | The immediate predecessor specifically — narrower than Correlation |
| Timestamp, Company | Company doubles as the partition key |
| Object Version | Which version of the Object this event produced |
| Schema Version | The event's *own* shape version — evolves independently of the Object Type's metadata version |
| Object Reference, Command Reference | Full traceability back to cause |
| Metadata Version | Which snapshot was active — required to correctly replay old events under the metadata that was true then, not today's |
| Execution Context | Actor Identity, snapshotted at the time — a Principal's roles can change later; the event reflects what was true when it happened |
| AI Context | Present only on AI-originated events — which model/prompt version acted |

- **Evolution:** additive-only within a Schema Version; a breaking shape change needs a new Schema Version, with consumers handling both during a transition window — the same expand/contract discipline as metadata.
- **Replay/Ordering:** guaranteed within a Company partition only; no cross-Company ordering is offered or needed.
- **Partitioning:** by Company — the concrete resolution to the scaling risk flagged in the Runtime Architecture's Part 9.
- **Retention:** indefinite by default, consistent with no hard deletes; cold-storage tiering is an infrastructure cost decision, out of Volume 0's scope.
- **Snapshots:** an optimization for long histories — a periodic state snapshot plus a replay-from-here pointer. The event log stays authoritative regardless.
- **Dead-letter handling:** a consumer that repeatedly fails moves to a dead-letter queue for investigation — this never blocks the Event Bus for other consumers or other Companies.
- **Idempotency:** every consumer tracks the last Event ID it processed per stream, required by at-least-once delivery (Runtime Architecture, Part 1).

## Part 8 — Engineering Standards

| Standard | Grounded in |
|---|---|
| Dependency rules, architecture validation | Software Foundation, Part 9 — automated in CI, not a manual review |
| Testing | Contract tests per Part 3 interface; tenant-isolation property tests; MVP Spec Part 8's acceptance suite |
| Logging, metrics, tracing | The Observability baseline in Part 2, enforced as CI-blocking convention |
| Performance budgets | A starting target, not physics: the Command pipeline's synchronous portion (through Event publication) meets a defined latency budget for the MVP's single-Type scenario — measured against real load once it exists, then tuned |
| Naming | Canonical Platform Language, Part 4 |
| Code review | Every PR touching `platform-core/` requires review from that runtime's owner — an ownership model, not a rotation |
| Branching / CI / CD | Trunk-based; metadata publishes on its own fast cadence, the monolith releases on its own slower one — two independent version axes, per Part 4 |
| Technical debt | Tracked as a `TechDebtItem` Type — the platform manages its own backlog the same way it manages a Work Order, rather than a spreadsheet living outside the system it describes |

## Part 9 — Bootstrap Implementation

1. **Empty database** — schema generated from the kernel Types (Type, Workflow Definition, Policy, Relationship Type themselves — the recursive case from the Universal Object Model, Part 3).
2. **Bootstrap metadata** — those kernel Types load first; nothing else can be authored without them existing.
3. **Identity** — the genuine bootstrapping paradox: no Policy exists yet to authorize creating the first credential. Solved by a one-time, out-of-band bootstrap secret, used exactly once, outside the normal Command pipeline — because the normal pipeline can't yet authorize anything.
4. **System Company** — the platform's own operational Company, created by the bootstrap process directly. Distinct from the first *customer* Company (Eltizam Egypt, once onboarded) — worth being precise these are two different records, not one.
5. **Administrator** — the first Identity, granted a bootstrap Role scoped to System Company, who authors everything else through normal Commands from here forward.
6. **Core Policies** — who may author Types/Workflows going forward. The bootstrap secret is invalidated the moment this step completes.
7. **Core Types** — Work Order and Asset, per the MVP Specification, Part 3.
8. **Core Workflows** — the Work Order Workflow, per the MVP Specification, Part 3.
9. **Platform Ready** — defined precisely as: every acceptance test in the MVP Specification, Part 8, passing.

## Part 10 — Definition of Done

| Dimension | Criterion |
|---|---|
| Architecture | All CI quality gates from Software Foundation, Part 9, green |
| Runtime | MVP Specification, Part 8's acceptance tests passing |
| Metadata | Publish, rollback, and expand/contract each demonstrated end to end, not just designed |
| Security | The ADR-004 amendment's cross-Company fuzz tests passing; the bootstrap secret confirmed invalidated post-setup |
| Performance | The Part 8 starting budget measured against real traffic, not asserted |
| Reliability | Dead-letter handling demonstrated; an Event Bus consumer failure confirmed not to affect other consumers or Companies |
| Observability | A single Command traceable end to end via Correlation ID across every runtime it touches |
| Testing | Contract tests exist for all ten Part 3 interfaces |
| Documentation | This document series stays current by the same test as everything else — its version numbers match what the ADR Log actually records, not what's aspirationally true |
| Developer Experience | The MVP Specification's own test still holds: a new Category 1 Type requires zero application code |
| Operational Readiness, Supportability, Maintainability, Scalability | Part 8's standards operating in practice, verified by the gates above — not restated as a separate checklist |

---

*Consistent with all nine binding documents. No new ADR required — this document concretizes existing decisions into executable contracts rather than making new architectural ones, the same clean result the Enterprise Experience Architecture reached.*
