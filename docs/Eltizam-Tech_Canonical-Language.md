# Eltizam-Tech — Canonical Platform Language

**Chief Software Architect Assessment**
**Grounds:** all seven binding documents to date
**Date:** 19 July 2026

**The same naming issue as last time, and it deserves a durable fix now rather than a fourth one-off patch.** This arrived as "Volume 8," which Volume 0's document list reserves for AI Architecture — and unlike the MVP Specification, which was at least thematically adjacent to Volume 7's original topic, a canonical-terms glossary has no relationship to AI Architecture at all. Two collisions in two documents means the pattern, not the number, is the problem: seven substantial technical documents now exist with no numbered home, while the original Volumes 1–6 have sat untouched since before this series began. Proposed below as ADR-011: retire the numeric Volume 1–11 scheme except Volume 0 itself, and let this series stay named, the way it already has been in practice. This document ships as **Canonical Platform Language**, not Volume 8.

## Part 1 — Core Vocabulary

Grouped by category. Terms already settled across prior documents get one line and a pointer; terms that were genuinely ambiguous — never resolved, or resolved differently in different places — get full treatment, because that's where this document actually earns its purpose.

**Already settled (see Volume 0 §0.2 / Universal Object Model):** Object/Business Object, Type, Event, Command, Relationship, Workflow, Policy, Company, Context, Identity/Principal, Projection, Attachment, Dimension, Capability, Module, AI Service, Persona. Asset, Work Order, Inspection, Permit, Visitor, Reservation, Lease, Vendor, Contract, Inventory — all Category 1 Business Objects (Universal Object Model, Part 1); none needs its own architectural definition, only a Type definition. Technician — a Role, not a distinct primitive; see Identity/Role below. Metadata, Runtime — used exactly as every prior document uses them; no ambiguity found.

**Genuinely contested — resolved here for the first time:**

| Term | Ruling | Why it was ambiguous |
|---|---|---|
| **Tenant** | Not a primitive. Informal synonym for **Company** when discussing the isolation mechanism specifically (ADR-004's own title uses it this way). Deprecated as platform vocabulary outside that narrow infrastructure context — use Company everywhere else. | Never formally defined; used casually since ADR-004 without being reconciled against Company |
| **Rule** | Not a primitive. Informal synonym for *one authored instance of* a Policy. "Policy" is the type name; "Rule" is acceptable only as casual shorthand for a specific one. | Risked becoming a second, competing primitive alongside Policy after the Runtime Architecture's own Rules/Validation/Policy consolidation |
| **Permission** | Not a stored thing. The *outcome* of a Policy evaluation — allow or deny — computed at access time, never persisted as its own record (Universal Object Model, Part 2, Tier 3). | Easy to mistake for a stored grant sitting on a Role |
| **Role** | A named set of Policy grants — an authorization concept. | Distinct from Persona (below) even though the two are usually configured together |
| **Persona** | A Workspace lens — an experience concept (EXA, Part 4). Tied to a Role but not the same thing: Role governs what's allowed, Persona governs what's shown. | The two get conflated constantly in casual conversation; worth the explicit split |
| **Session** | Infrastructure-layer term for the auth token's validity window. Narrower than **Context**, which also carries Identity resolution and Company scope. | "Session" and "Context" get used interchangeably; they overlap but aren't equal |
| **Service** | The Independent Review's taxonomy tier — Shared Business Service or Domain Service. Broader than **Capability**, which specifically means a *Platform* Capability (Volume 0). Every Capability is a kind of Service; not every Service is a Capability. | Newly introduced here without being checked against the existing Platform/Shared/Domain taxonomy |
| **Agent** | Specifically the Agent Orchestrator's multi-step construct (Runtime Architecture, Part 7) — narrower than the whole **AI Runtime**. | Risk of "Agent" and "AI Runtime" being used as if interchangeable |
| **Assistant** | The experience-layer word for interacting with the AI Runtime (EXA's AI Panel) — not a separate architectural component, the way "Workspace" is the UX word for a Persona's lens. | Same failure mode as Agent, from the UX side instead of the runtime side |
| **Automation** | Deprecated as platform vocabulary — genuinely ambiguous between a deterministic Workflow transition and a Tier 2/3 AI action, two very different mechanisms with different governance. Say which one is meant. | Not every ambiguity is worth forcing into one meaning, but this one hides a real governance distinction and needs splitting |
| **Job** | A Scheduler-triggered unit of background work — system-facing. Distinct from **Task**, which is person-facing (an Attention Feed item requiring action, EXA Part 10). | New term, undefined until now |
| **Schedule** | The timing metadata attached to a Job — a metadata type (Part 7, below), not a runtime concept. | — |
| **Trigger** | Used in two legitimate senses — a Scheduler time-trigger, or an Event Bus subscription causing a Workflow transition. Both are fine as long as which one is meant is clear from context; this is a benign homonym, not a conflict worth eliminating. | Worth naming explicitly *as* an acceptable exception, so nobody "fixes" it unnecessarily |

## Part 2 — Platform Grammar

| Legal | Illegal |
|---|---|
| Commands create Events (on success, via Object Runtime) | Objects directly emit Events (only Object Runtime does, after commit) |
| Objects have Types | Policies mutate data (they evaluate; they never write) |
| Workflows transition Objects (via Object Runtime's normal path, never directly) | Projections accept writes (they're rebuildable views, never a write target) |
| Policies evaluate Commands | AI bypasses Policy (an AI-issued Command is evaluated exactly like any other) |
| Relationships connect Objects | A Relationship implies or duplicates ownership (ownership stays exactly one Company regardless of Relationships — INV-02) |
| Projections observe Events | Queries modify state (a Query that mutates anything is a Command mis-named) |
| AI executes Commands (never a private write path) | A Runtime Tier depends on a higher Tier (Runtime Architecture, Part 4's dependency graph) |
| Identity creates Context | A Context outlives its originating session without re-resolution |

## Part 3 — Canonical Hierarchy

Your proposed chain — Enterprise → Company → Business Domain → Capability → Business Object → Metadata → Runtime → Infrastructure — conflates two different hierarchies into one, and that's worth splitting rather than patching. A Capability isn't something a Company *contains* the way a Business Object is; it's a platform-wide thing every Company *consumes*. Ownership and architecture layering aren't the same axis:

**Ownership Hierarchy:** Enterprise Group → Company → Organization Node → Business Object. Everything here is about who owns what.

**Architecture Layering:** already fully defined in the Software Foundation, Part 1 (Presentation → Experience → Application/API → Domain → Platform Runtime → Infrastructure). Everything here is about which layer a piece of code lives in, regardless of which Company's data it's processing.

Business Object sits at the bottom of the first and is acted on from the fourth layer of the second — it's the join point between the two hierarchies, not a single rung in one combined chain.

## Part 4 — Naming Standards

| Artifact | Convention | Example |
|---|---|---|
| Business Objects (Types) | PascalCase singular noun | `WorkOrder` |
| Commands | PascalCase verb + noun | `CreateWorkOrder` |
| Events | PascalCase noun + past-tense verb | `WorkOrderCreated` |
| Relationships | SCREAMING_SNAKE verb phrase | `TARGETS`, `ORIGINATES_FROM` |
| Workflows | Type name + "Workflow" | `WorkOrderWorkflow` |
| Policies | Namespaced, kebab-case | `workorder.supervisor-close` |
| APIs | Generic, Type-parameterized (MVP Spec, Part 6) | `/commands/{type}` |
| Runtime packages | kebab-case, matches Software Foundation's tree | `object-runtime` |
| Repository | Singular, one repo (ADR-009, Modular Monolith) | `eltizam-tech` |
| Database tables | snake_case, generated from Type metadata, never hand-authored | `work_order` |
| Message topics | `{type}.{event}` | `workorder.created` |
| ADR IDs | `ADR-NNN`, sequential, never reused | `ADR-011` |
| Document versions | `vMAJOR.MINOR`, bumped per amendment | `v0.3` |

## Part 5 — Object Lifecycle

Already fully specified across the Runtime Architecture (Part 2) and the MVP Specification (Part 4) — not re-derived here. Three states named in this document's own list needed disambiguation that hadn't been done yet:

- **Archive** — the ordinary end-of-life state transition. Reversible, Policy-governed, like any other transition.
- **Deletion** — should not exist as a distinct platform concept. Where casual language says "delete," the platform means Archive. Using "Deletion" for routine record removal risks implying something the architecture doesn't do.
- **Erasure** — the one genuinely distinct, rare case: legally compelled, irreversible data destruction (a right-to-erasure request). Deliberately named differently from Archive so the two are never confused in code or conversation — one is routine and reversible, the other is neither.
- **Recovery** — simply the reverse transition, Archived → Active, Policy-governed like any other. Not a special mechanism.

## Part 6 — Command & Event Taxonomy

| Term | Definition | Never |
|---|---|---|
| Command | A request to change state; can be rejected | Never modifies state directly — it's an intent, evaluated first |
| Query | A read | Never mutates state — if it does, it's a mis-named Command |
| Event | An immutable fact, published after a Command's effects commit | Never issued speculatively before commit |
| Task | A person-facing Attention Feed item requiring action (EXA, Part 10) | — |
| Job | A Scheduler-triggered, system-facing unit of background work | Never carries a multi-Company context (Runtime Architecture, Part 6) |
| Schedule | The timing metadata for a Job | — |
| Trigger | Either a time-trigger (Scheduler) or an event-subscription trigger — both legitimate, disambiguated by context | — |
| Notification, Approval, Alert, Escalation | All collapse into Task under EXA's unified Attention Feed | Never maintained as separate systems |
| Automation | Deprecated — say Workflow-automated or AI-Tier-2-automated instead | — |

## Part 7 — Metadata Taxonomy

Metadata has its own internal hierarchy — top-level authored categories, and sub-elements that live inside one:

- **Top-level:** Type, Workflow Definition, Policy, Relationship Type, Prompt, Dashboard.
- **Sub-elements:** Field and Validation (inside a Type), State and Transition (inside a Workflow Definition), View (inside a Dashboard's Widget composition), Role and Permission-evaluation-logic (inside a Policy), Search Index / Projection configuration (a property of a Type, not its own top-level category).
- **API, Integration, Configuration** — not metadata categories in their own right; API is *generated from* Type/Command metadata (MVP Spec, Part 6), Integration is the Runtime that consumes external metadata contracts, Configuration is the general word for "any of the above, authored rather than compiled."

All of it — top-level and sub-element alike — is owned by the Metadata Runtime, versioned through the one snapshot mechanism (Runtime Architecture, Part 3; confirmed uniform across every authoring tool in Software Foundation, Part 5). No sub-element has its own independent versioning story.

## Part 8 — AI Language

| Term | Maps to |
|---|---|
| AI Runtime | The whole engine — the Platform Capability |
| AI Agent | The Agent Orchestrator's multi-step construct specifically — narrower than AI Runtime |
| AI Assistant | The experience-layer word for it (EXA's AI Panel) — not a separate component |
| Prompt | A Prompt Registry entry |
| Tool | A Tool Registry entry |
| Knowledge | Not a primitive — informal word for what the Context Builder can draw from: the Embedding Store Projection plus Attachments |
| Memory | Conversation Memory, scoped per execution Context |
| Reasoning | A model behavior, not a stored primitive — its *output* becomes a Decision Trace event |
| Planning | The Agent Orchestrator's sequencing behavior — same caveat as Reasoning; each step becomes a Command |
| Recommendation | An `AIRecommendationIssued` Event |
| Automation | Deprecated — see Part 6 |
| Autonomous Action | Specifically Tier 3 (Independent Review, Part 7) |
| Human Approval | The Approval Workflow mechanism, same as any Human Approval elsewhere on the platform |
| Conversation | A bounded interaction sequence — itself a form of Context (EXA, Part 11), persisted via Conversation Memory |

## Part 9 — Invariants

Checked against Volume 0's existing seven. Some of your examples restate what a primitive already means by definition rather than adding a rule (Events are immutable, Commands express intent, Metadata is versioned — all true simply because that's what those words mean here, not independently violable). "Projections are disposable" restates "rebuildable, never authoritative" more precisely — recommend keeping the latter phrasing; "disposable" risks implying unimportant rather than recomputable. "Objects never bypass Object Runtime" and "Identity always precedes execution" belong to the Runtime Philosophy list (Runtime Architecture, Part 8) — implementation discipline, a different list from Volume 0's data-guarantee invariants, on purpose.

Three genuinely new invariants, worth adding to Volume 0 formally:

- **INV-08:** Policies never mutate data — they evaluate and return a decision, nothing more.
- **INV-09:** Queries never modify state.
- **INV-10:** A Relationship never implies or duplicates ownership — ownership remains exactly one Company (INV-02) no matter how many Relationships an object participates in.

Proposed as ADR-012, below, alongside this document's terminology rulings.

## Part 10 — Canonical Dictionary

Full multi-field treatment for the terms that most need it; a compact index for the rest, stated as a deliberate scope choice rather than a silent truncation — fifty-plus full entries would mostly repeat Part 1.

**Full entries:**

| Term | Definition | Owner | Depends on | Common mistake |
|---|---|---|---|---|
| Company | The ownership boundary; every Business Object belongs to exactly one | Object Runtime | Nothing | Confusing with Tenant (same thing) or Enterprise Group (different thing) |
| Context | Request-scoped bundle of Identity, Company scope, session | Identity Runtime | Metadata | Conflating the security Context with the UX "current focus" Context (EXA, Part 5) — related, not identical |
| Command | A request to change state, can be rejected | Object Runtime (executes), Policy & Rules (evaluates) | Metadata, Context | Treating it as equivalent to the Event it produces on success |
| Event | An immutable fact | Event Bus | Object Runtime | Trying to "undo" one — see Part 5, Erasure |
| Policy | A declarative condition over a Context | Policy & Rules Runtime | Metadata | Calling it a Rule as if that's a separate thing |

**Index (see Part 1, Part 7, or the named binding document for full definition):** Object, Type, Relationship, Workflow, Projection, Attachment, Dimension, Identity/Principal, Persona, Role, Session, Capability, Module, Service, Runtime, Metadata, Search, Dashboard, Integration, Extension, Configuration, Customization, Package, Marketplace, Agent, Assistant, Prompt, Tool, Knowledge, Reasoning, Planning, Recommendation, Autonomous Action, Task, Job, Schedule, Trigger, Notification, Document, Vendor, Contract, Inventory, Technician, and the full Business Object catalog from Part 1.

---

**Proposed ADR-011 — Retire the numeric Volume 1–11 scheme except Volume 0.** Context: two numbering collisions in two documents; the original narrative Volumes 1–6 have sat untouched since before this technical series began, and Volumes 7–11 were never written in their original form. Decision: Volume 0 remains numbered and binding; every other document in this series stays named, not numbered, as already practiced. Consequences: no future document needs to negotiate a slot in a scheme that's been inactive for seven documents running.

**Proposed ADR-012 — Adopt INV-08 through INV-10 and the Part 1 terminology rulings into Volume 0.** Context: this document found three genuinely new invariants and eleven terms that were either undefined or ambiguously used across the binding documents. Decision: add INV-08–10 to §0.3 and fold the Part 1 rulings into §0.6. Consequences: Volume 0 moves to v0.3.

---

*Given how much has accumulated unformalized across the last two documents, ADR-008 through ADR-012 are formalized in the ADR Log alongside this one, and Volume 0 moves to v0.3, rather than adding a sixth proposal to the pile.*
