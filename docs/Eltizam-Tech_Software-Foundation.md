# Eltizam-Tech — Software Foundation

**Chief Software Architect Assessment**
**Grounds:** Volume 0 v0.2, the Universal Object Model, the Runtime Architecture, the Independent Review, and the ADR Log — treated as constitution per this document's own instruction
**Date:** 19 July 2026

**One honest note before Part 1: "100 senior engineers starting tomorrow" and "narrow-first" are in real tension, and it should be resolved on purpose, not ignored.** Platform-core (Part 3) has a genuine Tier 0–1 critical path that maybe 15–20 engineers can usefully occupy in the first quarter — the dependency graph in the Runtime Architecture document doesn't parallelize past a point, no matter the headcount. Staffing 100 people against Week 1 tasks that support 20 doesn't produce a platform four times faster; it produces coordination overhead and premature domain code that ADR-005 already says not to write yet. The honest answer to "what do 100 engineers build first": roughly 20 build the platform core in Part 10's sequence, and the rest stage in behind each Tier as it goes live — not idle, but not all writing code in Week 1 either.

## Part 1 — Software Foundation

Your example stack has a redundancy worth naming rather than quietly fixing: **"Platform Services" and "Runtime Engine" are the same layer.** The eleven runtimes from the Runtime Architecture document — Metadata, Object, Event Bus, Policy & Rules, Workflow, Identity, Relationship, Projection, AI, Scheduler, Integration — already are both. Keeping them as two layers invites someone eventually building a second, competing "platform services" layer beside the runtimes that already do that job. Proposed as ADR-008, below.

Six layers, not seven:

| Layer | Owns | Never contains |
|---|---|---|
| **Presentation** | Rendering only (Volume 10 territory) | Any business logic, any direct Runtime call |
| **Experience** | Orchestration — assembling Context, Workspace, Search results for a Persona | Data mutation of any kind |
| **Application/API** | Request validation (shape, not business rules), Context construction, routing to Commands | Business logic — a request handler routes, it doesn't decide |
| **Domain** | Modules (configuration only) and Domain Services (CRM, Vendors, per ADR-006) | New Runtime code — Domain expresses itself as metadata, with the sandboxed-script escape hatch as the rare exception |
| **Platform Runtime** | The eleven runtimes; the only layer permitted to touch the Event Bus or write to the database | Any vertical-specific concept — nothing here should ever contain the word "asset" or "mall" |
| **Infrastructure** | The actual database engine, message bus, cloud provider — hidden behind ports | Anything a Runtime's core logic depends on directly; only adapters reach this layer |

## Part 2 — Source Code Architecture

**Modular Monolith, not microservices — for the same reason ADR-005 said prove-before-platformize.** Splitting into services encodes a boundary decision permanently, in infrastructure, before the boundary has been tested against real usage. The Independent Review's own finding — "everything currently labeled a Platform Capability is asserted, not proven" — is a direct argument against microservices right now: a service boundary drawn around an unproven abstraction is expensive to redraw later; a package boundary inside one deployable unit is not. This isn't either/or against Hexagonal, Clean Architecture, or DDD — those operate at a different zoom level and apply *inside* the monolith:

- **Modular Monolith** = the deployment topology (one deployable unit, hard internal module boundaries, enforced at build time)
- **DDD** = the discipline deciding where those boundaries go — using the Type/Business Object taxonomy already derived in the Universal Object Model, not new terminology invented fresh
- **Hexagonal/Ports-and-Adapters** = the internal structure of *each* runtime package — core logic depending only on interfaces, concrete infrastructure swapped in at the edge, which is what keeps Volume 0 §0.4's "database technology is out of scope" true in code, not just in prose
- **Vertical Slice** = how individual Domain Services within the Domain layer get organized once there's more than one

Proposed structure:

```
eltizam-tech/
├── platform-core/
│   ├── metadata-runtime/        {core/, ports/, adapters/}
│   ├── object-runtime/
│   ├── event-bus/
│   ├── policy-rules-runtime/
│   ├── workflow-runtime/
│   ├── identity-runtime/
│   ├── relationship-runtime/
│   ├── projection-runtime/      # search + reporting + embeddings, one primitive
│   ├── ai-runtime/
│   ├── scheduler/
│   └── integration-runtime/
├── domain-services/              # empty at bootstrap, per ADR-005
├── modules/
│   └── cafm/                     # configuration only — no source code
├── metadata/                     # authored Type/Workflow/Policy definitions, versioned
├── sdk/
├── tooling/                      # the Metadata Workbench, Part 5
└── experience/                   # thin, Volume 10 territory
```

Each `platform-core` package is internally hexagonal: `core/` never imports a concrete database driver or message-bus client — only its own `ports/` interfaces, implemented by `adapters/`. That's the enforcement mechanism, not just the diagram, for "never bypass the Object Runtime" and "database technology is out of scope."

## Part 3 — Platform Core

Stated once so it doesn't need repeating eleven times: every runtime talks to every other through its published interface or the Event Bus — never a shared database table, never a direct call into another runtime's internals.

| Runtime | Owns | May depend on | Forbidden to depend on |
|---|---|---|---|
| Metadata | Type/Workflow/Policy definitions, the versioned snapshot | Nothing | Everything else — this is the root |
| Identity | Authentication, Context construction | Metadata | Object, Workflow, any domain concept |
| Policy & Rules | Validation, business rules, access evaluation | Metadata | Object Runtime's internals directly — it evaluates, it doesn't write |
| Object | The only writer of Business Objects | Policy & Rules, Identity | Workflow, AI, Projection |
| Event Bus | Publishing committed writes | Object Runtime | Nothing downstream — no upstream dependents by design |
| Workflow | State machines over Business Objects | Metadata, Event Bus, Object (via its public write path only) | Direct object mutation |
| Relationship | The object graph | Object, Event Bus | Domain-specific relationship *meaning* — it stores typed edges, not what they mean to CAFM |
| Projection | Search, Reporting, Embeddings | Event Bus | Ever being treated as authoritative by anything upstream |
| AI | Assistive/automated/autonomous actions, Independent Review's tiers | Metadata, Identity, Workflow, Object, Event Bus | A private write path — every AI action re-enters through Workflow/Object like any actor |
| Scheduler | Time-based triggers | Workflow, Identity | Holding a multi-Company context, ever |
| Integration | External in/out | Identity, Object | Bypassing Policy & Rules for external callers |

## Part 4 — Domain Development Model

One worked example stands for all six — Inspection, Visitor, Reservation, Permit, Parking, and Lease are all Category 1 Objects (Universal Object Model, Part 1), so the process is identical. Take **Permit**:

1. Author a `Type` in the Type Designer — fields, no code.
2. Author a `Workflow Definition` if its lifecycle needs more than Active/Archived — states and transitions, no code.
3. Declare its `Relationship` types — e.g. `Permit ISSUED_FOR Space` — no code.
4. Author `Policy` rules — who creates, views, approves — no code.
5. Optionally declare its AI Context Projection — no code.

**Auto-generated from those five steps:** the REST/GraphQL surface, the default form, the Search/Projection index, Object Runtime envelope enforcement (ownership, effective dating, versioning), the full audit trail — none of it written per Type, all of it a property of being a Type at all.

**Handwritten, and it should be rare:** only logic Policy metadata genuinely can't express — say, a Permit expiry calculation against an external regulatory calendar. That goes in the sandboxed scripting layer (Runtime Architecture, Part 5), never a new bespoke service.

**How much code should get written for Permit specifically? None.** Not an aspiration — the actual test of whether Parts 1–3 are correctly designed. If shipping Permit requires a pull request touching a runtime package, something upstream is wrong, not this Type.

## Part 5 — Metadata Authoring

Eight tools in your list, one underlying system: a **Metadata Workbench**, not eight independently built tools with eight different persistence and versioning stories. Type Designer, Form Designer, Workflow Designer, Policy Designer, Relationship Designer, and API Designer are all views over the same versioned metadata store from the Runtime Architecture's Part 3 — reading and writing the same snapshot-and-publish mechanism, which is what makes expand/contract deployment safety apply uniformly instead of being reinvented per tool. Dashboard Designer and AI Prompt Designer are the genuine outliers — they configure Projections and the Prompt Registry respectively, adjacent systems, not the core Type/Workflow/Policy triad — worth building later, not first.

## Part 6 — Experience Architecture

Extending the context-assembly philosophy already established in the Independent Review, Part 6:

- **Workspace** = a Persona's default view (Volume 0's Role Workspace)
- **Context** = whatever Object or Event currently has focus; the Experience layer assembles Relationships, history, and available Commands around it on demand
- **Command Palette** = the direct UX surface of the Command primitive — everything reachable through it is a Command, nothing bypasses Policy by going through the palette instead of a form
- **Search** = queries the Projection layer only, never the Object Runtime directly
- **AI** = ambient from any Context, using the Context Builder scoped to whatever's focused — never a separate "AI mode"
- **Notifications and Tasks** = both Projections/Events surfaced to a Persona; "Tasks" is a query over Workflow Instances awaiting this actor
- **Cross-domain navigation / context switching** = following Relationships, not switching modules — graph traversal is the mechanism, not just the philosophy
- **Company/tenant switching** = a new execution Context per the ADR-004 amendment, architecturally a new session even where the UI makes it feel seamless — a hard requirement, not a UX preference

## Part 7 — Development Workflow

Your proposed flow is right for the rare case and too heavy for the common one — worth splitting into two paths:

**Common path (most feature work):** Idea → does an existing Type/Workflow/Policy cover this? → Metadata → Tests → Release. No ADR, no Runtime change — this path should be fast, and if it isn't, that's a signal the platform core is under-built, not that the process needs more steps.

**Rare path (genuine platform change):** Idea → ADR → Domain Design → Runtime code → Tests → Documentation → Release → Marketplace Package, only if partner- or customer-facing.

Most day-to-day CAFM feature work over the next year should live entirely in the common path. If it doesn't, Parts 1–4 need revisiting before more features get added.

## Part 8 — Platform SDK

Six terms in your prompt, three technical mechanisms underneath them:

| Term | Mechanism | Code involved |
|---|---|---|
| Configuration | Metadata authoring | None |
| Customization | Tenant-scoped metadata (custom fields, custom Workflow Definitions) | None |
| Extension | Sandboxed scripting layer | Yes — resource-limited, versioned separately, zero direct database access |
| Plugin | — | Deliberately not a category. What this usually means is Extension or Integration; a true loadable-binary plugin model is what Runtime Architecture Part 5 already recommended against |
| Integration | Integration Runtime's sanctioned external path | Yes, but external to the platform's own runtime, never a private channel in |
| Marketplace Package | A versioned bundle of Configuration + Extension + Integration | Distribution, not a fourth mechanism |

## Part 9 — Runtime Quality Gates

Each gate ties to a principle already established, not a generic CI checklist:

| Gate | Enforces | Mechanism |
|---|---|---|
| No package imports across Tier boundaries out of order | Part 3's dependency table | Static dependency-graph analysis in CI, not a documented convention |
| No direct database driver imports outside Object Runtime's adapters | "Never write except through Object Runtime" | Lint rule scoped by package |
| Every Command handler publishes ≥1 event on success, 0 on failure | "Never publish before commit" | Contract tests against the Event Bus, run per PR |
| Every new Type definition declares an owning-Company field | INV-02, generalized past the one gap already found in Asset | Metadata schema validation at publish time |
| Cross-Company query fuzzing against RLS policies | The ADR-004 amendment | Property-based tests before every release, not just at ADR sign-off |
| Metadata consistency (Relationship types reference real Types, Workflow states reachable) | Metadata Runtime's own integrity | Validator on every metadata publish, not just at authoring time |
| Policy simulation against sampled real access patterns | Catching accidental lockouts or leaks before shipping | Required gate before any Policy change reaches production |

## Part 10 — Platform Bootstrap

Sequenced by the Tier dependency graph, not calendar ambition — sized for roughly 15–20 engineers through Quarter 1, per the note at the top, not 100:

- **Week 1:** Identity Runtime, Metadata Runtime skeleton, the execution-Context object (ADR-004 amendment) — nothing else can start before these. CI's first quality gate (dependency direction) live from day one, not retrofitted once there's code to violate it.
- **Week 2:** Object Runtime with the full envelope. First Type authored is a throwaway smoke-test Type, deliberately not a business capability — validating mechanics, not shipping a feature.
- **Weeks 3–4:** Event Bus, Policy & Rules Runtime — Commands validated, committed, and published end to end.
- **Month 1 close:** Workflow Runtime and the metadata snapshot/versioning mechanism. Milestone: the exact "create a corrective maintenance work order" pipeline from the Runtime Architecture document, working end to end, on a placeholder Type — before Asset or WorkOrder exist at all.
- **Months 2–3 (rest of Q1):** Relationship Runtime, a minimal Projection Runtime, and the Type Designer only — not all eight authoring tools yet. First *real* Types get authored here: Asset (closing INV-02 in code, not just in Volume 0), then ServiceRequest and WorkOrder, built entirely as metadata against a now-working core — the actual test of whether Parts 1–4 hold.
- **Quarter 2:** AI Runtime at Tier 1 (assistive only), the remaining Designer tools, and the first real validation against one Eltizam Egypt contract. Of the four in the current portfolio, Hadaba carries at least one documented facility-readiness issue from the pool handover assessment — probably not the cleanest first pilot for a software validation exercise, worth weighing against whichever of CIB, Secon, or Etapa has the least operational noise right now.
- **Year 1:** A second vertical (Property or Community, per ADR-005) begins only once CAFM has run long enough in production to show which Platform Capabilities were genuinely shared and which need to move to Domain Services — the "rule of three" happening for real, not asserted in a document. A customer outside Eltizam Egypt's own portfolio is a Year 2 conversation at the earliest.

---

**Proposed ADR-008 — Collapse "Platform Services" and "Runtime Engine" into one Platform Runtime layer.** Context: the requested seven-layer stack lists them separately; the Runtime Architecture document already defines eleven runtimes that are both. Decision: one layer, per Part 1. Consequences: prevents a second, competing services layer being built beside the runtimes that already do that job.

**Proposed ADR-009 — Modular Monolith as the starting source code architecture.** Context: Part 2 required a recommendation among Monolith/Modular Monolith/Microservices/Hybrid. Decision: Modular Monolith, with Hexagonal internals and DDD-derived module boundaries, per Part 2. Alternatives considered: microservices from day one — rejected for the same reason ADR-005 rejected platformizing before proof; a service boundary is far more expensive to redraw than a package boundary once it's wrong. Consequences: the folder structure in Part 2 becomes the actual constraint developers build inside, not a diagram.

---

*Consistent with Volume 0 v0.2, the Universal Object Model, the Runtime Architecture, the Independent Review, and the ADR Log. ADR-008 and ADR-009 are proposed here, not yet formalized in the ADR Log — the next consolidation pass should close them the way the last one closed ADR-004 through ADR-007.*
