# Eltizam-Tech — Runtime Architecture

**Chief Platform Architect Assessment**
**Grounds:** Volume 0 (Enterprise Meta-Architecture) and the Independent Architecture Review
**Date:** 19 July 2026

**Framing note:** the cleanest way to organize this many runtimes is the split Kubernetes itself uses — a **control plane** holding declarative desired-state (metadata, rules, workflow definitions, permissions) and a **data plane** that executes it (objects, events, search, notifications). Nothing in the data plane should ever define its own rules independently of the control plane — that's the fastest way to end up with logic living in two places again, which is exactly the problem "configuration over customization" exists to prevent.

---

## Part 1 — Runtime Architecture

Your example list has three items that aren't really three engines: **Rules Engine, Validation Engine, and Policy Engine** are the same evaluation problem — take input, a Company context, and a set of authored conditions; return allow/deny/derive — with three different metadata sources. Building three separate engines means three ways to get the evaluation order wrong. I'd consolidate them into one **Policy & Rules Runtime** with three rule categories.

That gives eleven runtimes, not fifteen.

**Control Plane**

| Runtime | Purpose | Depends on | Failure handling |
|---|---|---|---|
| **Metadata Runtime** | Source of truth for schema, forms, workflow definitions, permission models, relationship types | Nothing — this is the root | Fails closed: unresolvable metadata rejects the request, never falls back to a default |
| **Policy & Rules Runtime** | Validation rules, business rules, and access policies through one engine, three rule categories | Metadata Runtime | Fails closed on policy; validation failures return structured errors, never partial writes |
| **Workflow Runtime** | Compiles Workflow Definitions into executable state machines; issues *commands*, never writes data itself | Metadata, Policy & Rules | A stalled instance blocks that instance only — never the Object Runtime's ability to accept new writes |
| **Permissions/Identity Runtime** | Resolves "can this actor, in this Company context, do this" — consumed by every runtime, not just the API edge | Metadata Runtime | Fails closed, always — zero tolerance for degraded-mode bypass |

**Data Plane**

| Runtime | Purpose | Depends on | Failure handling |
|---|---|---|---|
| **Object Runtime** | The *only* component permitted to write Business Objects; enforces ownership/effective-dating/versioning on every write | Policy & Rules, Permissions | Transactional — a failed write commits nothing and publishes nothing |
| **Event Bus** | The only path by which a committed write becomes visible to the rest of the system | Object Runtime | At-least-once delivery, idempotent consumers — cheaper and more honest than promising exactly-once |
| **Relationship Runtime** | Maintains the object graph; sub-system of Object Runtime or a separate graph store per the Volume 0 §0.4 technology decision | Object Runtime, Event Bus | Degrades to "temporarily stale," never to "writes silently dropped" |
| **Search/Index Runtime** | Read-optimized index, built from events | Event Bus | Pure projection — rebuildable from the event log at any time; never a write path |
| **Reporting/Analytics Runtime** | Aggregates and dashboards, built from events | Event Bus | Same guarantee as Search — projection, rebuildable, never authoritative |
| **Notification Runtime** | Fans out events to channels | Event Bus | Delivery failures logged and retried; never block the originating transaction |
| **Scheduler** | Triggers time-based workflow transitions and background jobs | Workflow, Permissions | Every job carries an explicit Company context at trigger time — see Part 6 |
| **Integration Runtime** | The only sanctioned path for external systems in or out | Permissions, Object Runtime | A call that bypasses this path isn't a failure mode to handle — it's not a category that should be able to exist |
| **AI Runtime** | Spans both planes — reads Metadata to know what's configurable, writes only through Workflow/Object Runtime like any other actor | Metadata, Permissions, Workflow, Object, Event Bus | Detailed in Part 7 |

### Worked example — "Create a corrective maintenance work order"

This is also Part 2's object lifecycle — creation through event publication is one sequence, not two:

1. **API Gateway** authenticates via Permissions/Identity Runtime and resolves exactly one active Company context for this request — resolved once, attached immutably, never re-derived mid-request.
2. **Metadata Runtime** resolves the WorkOrder schema and which Workflow Definition applies — corrective maintenance may use a different definition than preventive, because that's configuration, not a code branch.
3. **Policy & Rules Runtime** validates the payload, then evaluates business rules — e.g. a `Retired` asset cannot receive new work orders.
4. **Permissions Runtime** confirms the actor may create a WorkOrder in this Company context, and — if a `serviceRequestId` is supplied — that the linked ServiceRequest shares the same owning Company. This ownership-consistency check is what closes the INV-02 gap flagged in Volume 0.
5. **Object Runtime** commits the WorkOrder in one transaction: identity, owning Company, effective-dating fields, version 1.
6. Only after commit does Object Runtime publish `WorkOrderCreated` to the **Event Bus**. Nothing downstream ever fires from an uncommitted write — that's what keeps the Event Bus trustworthy as the single source of truth.
7. **Workflow Runtime**, subscribed to the event, instantiates a Workflow Instance in the `Open` state and evaluates auto-assignment through the Policy & Rules Runtime — not logic of its own.
8. In parallel, none blocking the original commit: Search indexes it, Notification alerts the assigned team, Reporting updates dashboards, and — if Tier 1 AI is enabled — AI Runtime evaluates classification/priority and publishes its *own* `AIRecommendationIssued` event rather than touching the WorkOrder directly. A human, or a Tier 2 auto-accept rule, acting on that recommendation re-enters at step 4 like any other actor.

## Part 2 — Object Lifecycle

The rest of the stages map onto runtimes already defined, not new ones:

- **Creation → Validation → Ownership** — steps 1–5 above.
- **Versioning** — every write is a new version, never a mutation in place.
- **Relationships** — resolved/maintained by the Relationship Runtime as a consequence of events, never written directly by callers.
- **Workflow** — Workflow Runtime, event-driven, as above.
- **AI enrichment** — AI Runtime, as its own actor, producing its own events — never a silent mutation of the original object.
- **Search indexing / Reporting** — pure projections, always rebuildable, never authoritative.
- **Audit** — not a separate stage or runtime. Audit *is* a read view over the Event Bus; a dedicated "Audit Runtime" would just be a second, competing source of truth for something the Event Bus already guarantees.
- **Archiving** — a state transition, not a deletion and not a separate pipeline; goes through Object Runtime like any other write, consistent with INV-01.

## Part 3 — Metadata Execution

Metadata is authored declaratively but should never be interpreted raw on every request — that's slow and makes caching nearly impossible. Salesforce and ServiceNow both compile authored metadata into an optimized, versioned **Runtime Metadata Snapshot** before it ever meets live traffic. Forms, API contracts, validation rules, workflow definitions, permission sets, search schemas, report definitions, and AI prompt templates are all generated from one snapshot, not independently interpreted by each consumer.

- **Caching:** one immutable snapshot per published version, held in memory at the edge closest to each runtime; a publish creates a new snapshot rather than mutating the old one.
- **Versioning:** semantic-versioned metadata packages; every environment is pinned to a specific published version, never to "whatever's currently being edited."
- **Safe deployment — expand/contract, not big-bang:** a new metadata version deploys alongside the old one. Workflow instances already in flight keep running against the version active when they started; only new instances pick up the new one. This is the only way to change a workflow definition without corrupting objects mid-transition — a detail "everything configurable" doesn't solve automatically; it has to be designed in.

## Part 4 — Runtime Dependency Graph

- **Tier 0:** Metadata, Permissions/Identity — nothing else can start without these.
- **Tier 1:** Policy & Rules, Object Runtime — depend only on Tier 0.
- **Tier 2:** Event Bus (depends on Object Runtime having something to publish); Workflow Runtime (depends on Metadata + Event Bus).
- **Tier 3:** Search, Reporting, Notification, Relationship Runtime, AI Runtime (Tier 1/2), Integration Runtime — pure consumers of the Event Bus.
- **Tier 4:** Scheduler — needs Workflow, Object, and Permissions all already running before it can safely trigger anything.

The cycle people usually build by accident is Workflow Runtime writing directly back to objects, which then needs Object Runtime to know about Workflow Runtime. The fix is structural: Workflow Runtime never writes directly — it calls Object Runtime's normal write path, the one any other actor uses. That keeps the graph one-directional.

## Part 5 — Extension Model

| Model | Upgrade safety | Sandboxing | Verdict |
|---|---|---|---|
| Raw plugins/binaries | Poor — breaks on every core upgrade | Hard to enforce | Avoid |
| Packages (versioned config + code bundles) | Good, if versioned against a stable API | Depends on contents | A distribution mechanism, not a logic model on its own |
| Scripts (scoped, sandboxed) | Good, if the sandbox API versions separately from core | Strong, if resource-limited | Recommended as the escape hatch |
| Marketplace extensions | Depends on the underlying model | Depends on the underlying model | A distribution layer on top of one of the others |
| SDK / APIs | Excellent | N/A — runs outside your runtime entirely | Recommended as the primary path for real external systems |
| Low-code (metadata) extension | Best — extensions are just more configuration | Automatic — already governed by Policy & Rules | Recommended default for the other 80% |

**Recommendation:** low-code/metadata extension as the default — a partner configuring a new form, rule, or workflow is just authoring more metadata, already governed by Part 3. For logic metadata genuinely can't express: a sandboxed scripting layer on the Apex model, not a general plugin architecture — resource-limited, versioned independently from core, zero direct database access, every effect routed through the Object Runtime's normal write path. Nothing gets a private door to the database — that's what actually keeps upgrades safe, more than any versioning scheme on its own.

## Part 6 — Multi-Tenant Runtime, and Resolving ADR-004

ADR-004 solves data isolation and leaves session/authorization-context isolation open — flagged in the Independent Review; here's the concrete fix.

**The core move:** Company context stops being re-derived per query and becomes an immutable, signed **execution context** attached once at the start of a request or job, threaded through every runtime call below it. No runtime accepts "which Company" as a caller-supplied parameter it trusts — it reads the context, which only Permissions/Identity Runtime is allowed to set.

- **Authentication** confirms identity. **Authorization and Company-context resolution** are a separate second step, never conflated — "single identity across companies" means authentication alone can't tell you which company a request is scoped to.
- **Data isolation:** ADR-004's shared-database-plus-Tenant-ID is a fine cost model, but enforcement should move from query wrappers (bypassable if a query is hand-written) to **database-native row-level security** as the primary layer, with the wrapper as a redundant second layer, not the only one.
- **Session isolation:** switching from Company A to Company B issues a new execution context, not a mutated one — architecturally a new session, even if the UI makes it feel seamless.
- **Background jobs / scheduled tasks** are where isolation most commonly leaks, because nobody watches a batch job the way they watch a live session. Every Scheduler-triggered job carries one explicit Company context set at trigger time; a legitimately cross-company job (a portfolio report) is modeled as N single-company jobs whose *results* are aggregated afterward — never one job holding a multi-company context.
- **AI context** inherits the same execution context as whatever triggered it. No ambient "see everything" mode — an AI Runtime call sees exactly what the triggering actor could see.

This is the amendment I'd write into ADR-004 directly: keep the shared-database approach, add native RLS as the primary enforcement layer, and formalize the execution-context object as the one thing every runtime reads Company from.

## Part 7 — AI Runtime

Organizing principle: **AI has no special back door.** Every AI action reaches the Object Runtime through the exact Workflow/Permissions path a human actor uses. That's what makes Tier 2/3 AI auditable at all — in the event log, an AI-initiated and a human-initiated action differ only by an actor-type field, never by which path they took.

| Component | Role |
|---|---|
| **Prompt Registry** | Versioned, metadata-managed templates — governed like Workflow Definitions, not hand-edited in code |
| **Context Builder** | Assembles what the model sees, scoped to the caller's execution context — never a raw database query |
| **Tool Registry** | The finite set of actions AI may invoke, each mapped to an existing Workflow/Object command — AI never gets a capability a human role couldn't also hold |
| **Agent Orchestrator** | Sequences multi-step actions; each step still passes Permissions individually — an approved plan doesn't pre-authorize its later steps |
| **Model Router** | Selects model by task/cost/latency — an infrastructure concern, deliberately outside Volume 0's scope per §0.4 |
| **Conversation Memory** | Scoped per execution context, never shared across Companies; subject to the same effective-dating/versioning envelope as any other Business Object if it persists |
| **Embedding Store / Semantic Search** | Same rule as Search/Reporting: a projection built from events, never authoritative, rebuildable |
| **Decision Trace** | Not a separate log — it's the `AIRecommendationIssued`/`AIActionExecuted` events already on the Event Bus, which is what makes "which model version served which decision" answerable without new infrastructure |
| **Human Approval** | A Workflow Definition like any other — Tier 3 actions route through an approval Workflow Instance, not a bespoke mechanism |
| **AI Governance** | The policy layer, evaluated by the same Policy & Rules Runtime as everything else — a rule category, not a fourth engine |

Agents and long-lived memory are the two components I'd build last — they need the Event Store and Relationship Engine to be real before there's durable, structured context worth reasoning over.

## Part 8 — Runtime Philosophy

Principles worth making genuinely non-negotiable — enforced by review, ideally by the platform refusing to start otherwise:

1. Never bypass metadata — no field, form, or workflow exists outside the Metadata Runtime, including ones the platform team builds for itself.
2. Never write to a Business Object except through the Object Runtime — not from a script, a migration, or an admin console.
3. Never publish an event before the write that caused it has committed.
4. Never treat a Search or Reporting index as authoritative — if the event log and the index disagree, the event log wins, always.
5. Never give AI a capability a human role couldn't also be granted.
6. Never let a background job run without an explicit, single Company context.
7. Never mutate metadata a running Workflow Instance depends on — expand/contract, not in place.

## Part 9 — Critical Review

Turning the same scrutiny on what's above:

- **The Event Bus is a single point of failure by construction.** Every write-visible-to-the-system path runs through it — right for coherence, but its throughput and availability set the ceiling for the whole platform. Needs horizontal partitioning, most naturally by Company, designed in from the start, not bolted on once volume becomes a problem.
- **The Policy & Rules consolidation in Part 1 is a real bottleneck risk if it isn't partitioned.** Collapsing three engines into one is right for consistency, wrong if every validation, rule, and access check funnels through one execution path with no independent scaling. Fix: one logical runtime, independently scalable evaluation workers per rule category — not one literal process.
- **Metadata-interpreted-at-runtime is a real performance trade-off, not a solved problem.** Even Salesforce and ServiceNow compile and cache aggressively rather than interpreting raw metadata per request. Part 3 already commits to that, but "everything configurable" without that compilation step would be a measurable latency cost, not a free abstraction.
- **Row-level security as the primary tenant boundary has an operational cost most teams underestimate:** every future schema change now needs its RLS-policy implications reasoned through — a standing discipline requirement, not a one-time setup cost.
- **The dependency graph in Part 4 assumes discipline that erodes under deadline pressure.** The most common way real platforms end up with circular dependencies is someone adding "just one" direct write path to save time during an incident. This needs to be a build-time enforced rule, not a documented convention.

## Part 10 — Platform Evolution (Designing for 2040)

**Likely to change:** the specific database technology, the specific cloud vendor, the specific AI model and vendor, the graph-vs-relational choice for the Relationship Engine, the specific message-bus technology behind the Event Bus.

**Should remain stable regardless:** the Business Object envelope (ownership, effective dating, versioning) from Volume 0, the event schema/taxonomy as the historical record, the Relationship type system as a vocabulary, and the external API contracts the Integration and AI Runtimes expose. Those are what a 2040 team would have to painfully reconstruct from history if left implicit — everything on the "likely to change" list is closer to a deployment detail than to the platform's identity, which is exactly why Volume 0 §0.4 keeps those decisions out of the meta-architecture.

---

*This document assumes Volume 0's meta-model and treats the Independent Review's Part 5 taxonomy and ADR-004 concern as inputs, except where Part 6 proposes the concrete resolution for ADR-004 itself.*
