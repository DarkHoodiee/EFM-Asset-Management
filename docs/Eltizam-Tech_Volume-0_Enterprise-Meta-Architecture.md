# Volume 0 — Enterprise Meta-Architecture

**Eltizam-Tech Enterprise Blueprint**
**Status:** v0.3 — Architecture Discovery Phase
**Date:** 19 July 2026 (v0.1 and v0.2 issued same day; v0.3 amended same day per ADR-011 and ADR-012)
**Scope:** Defines the fundamental concepts, abstractions, and non-negotiable invariants that every other document in this series must conform to.

**v0.3 changes:** adds INV-08, INV-09, INV-10 (§0.3); folds in the Canonical Platform Language's terminology rulings (§0.2); retires the numeric Volume 1–11 scheme except this document, per ADR-011 (§0.0). See the ADR Log for ADR-008 through ADR-012.

---

## 0.0 Standing of This Document Relative to the Rest of the Series

As of v0.3, "this series" means something more specific than it did at v0.1: this document, the Universal Object Model, the Runtime Architecture, the Independent Review, the ADR Log, the Software Foundation, the MVP Specification, the Enterprise Experience Architecture, and the Canonical Platform Language — eight named documents, none of them numbered, all of them binding. **The original numeric Volume 1–11 scheme is retired except for this document (ADR-011).** Two separate documents collided with slots in that scheme ("Volume 7," "Volume 8") before either was resolved case by case; the durable fix was retiring the pattern, not patching each instance. Volumes 1–6's existing draft content stands as historical input to this series, not as an actively maintained numbered track.

Formally logged as ADR-005 and ADR-007 (v0.1→v0.2) and ADR-011, ADR-012 (v0.2→v0.3) in the ADR Log.

## 0.1 Purpose and Authority

Volume 0 is the constitution beneath this series, not a chapter alongside it. Every other document must trace its concepts back to the abstractions defined here. If a document needs a concept that doesn't exist in this meta-model, this volume gets amended first, and the amendment is logged as an ADR. Nothing skips that sequence, including this document's own gaps — v0.1 through v0.3 all exist because that rule was applied to this document too, not just to the ones built on it.

## 0.2 The Meta-Model: Core Abstractions

- **Platform Capability** — A reusable service (Work Orders, Contracts, Inventory, AI, Workflow, etc.) that owns no vertical-specific meaning. Consumed by modules; never imports from one.
- **Module** — A commercial packaging of capabilities, configuration, and role workspaces for a vertical. Ships zero business logic of its own.
- **Type** — The metadata definition of a Business Object category — itself stored using the same model it defines.
- **Business Object** — Any first-class entity with identity, ownership, and history. Every instance carries the same envelope — owning Company, effective-dating pair, version history, Dimension tags. ("Object," as used in the Universal Object Model, is shorthand for the same primitive.)
- **Business Asset** — A specialization of Business Object for anything that generates or consumes value. `OperationalAsset` is an early instance; it doesn't yet carry an owning Company (INV-02).
- **Command** — A request to change state, distinct from the Event that records it happened. Can be rejected by the Policy & Rules Runtime; an Event, once published, never is.
- **Relationship** — A typed edge between any two Business Objects, configurable per deployment. Never implies or duplicates ownership (INV-10).
- **Event** — An immutable fact. Every Business Object's current state is a projection of its events, not the reverse.
- **Policy** — A declarative condition evaluated against a Context, covering validation, business rules, and access control in one primitive. Never mutates data (INV-08). "Rule" is acceptable only as informal shorthand for one authored instance of a Policy — not a separate primitive. "Permission" is the computed outcome of a Policy evaluation, never a stored record.
- **Workflow Definition / Workflow Instance** — A Definition is configurable metadata; an Instance is the event-sourced record of one object moving through it.
- **Company** — The ownership boundary. Every Business Object belongs to exactly one. "Tenant" is an informal synonym used only when discussing the isolation mechanism itself (ADR-004) — not a separate primitive.
- **Enterprise Group** — A voluntary association of Companies conferring no shared ownership.
- **Organization Node, Geography Node, Dimension** — Independent, customer-defined classification axes.
- **Identity/Principal** — The actor a Context and every Event's `actor` field resolves to. Distinct from a Business Object representing a person as a record. **Role** is a named set of Policy grants tied to an Identity; **Session** is the narrower, infrastructure-layer term for a Context's token validity window.
- **Context** — The request-scoped, immutable bundle of Identity, Company scope, and session that every Command and Policy evaluation runs inside. Distinct from the experience-layer "current focus" Context defined in the Enterprise Experience Architecture — related, not identical.
- **Persona / Role Workspace** — Defines what a user sees and can do; belongs to the Experience Architecture. Governs what's shown; Identity/Principal is what every runtime checks against.
- **Projection** — A derived, rebuildable view over Events and Business Objects, never authoritative. Search, Reporting, and the AI Embedding Store are all instances of this one primitive.
- **AI Service** — A Platform Capability with its own contract: input, output, confidence score, human-in-the-loop policy.
- **Attachment** — A reference to externally-stored binary payload; the payload itself is never part of the Business Object model.

Full terminology rulings — including Service vs. Capability, Agent vs. AI Runtime, Automation's deprecation, and Job/Schedule/Trigger — are in the Canonical Platform Language document; this section carries only what changes the core abstraction list itself.

## 0.3 Non-Negotiable Invariants

| # | Invariant | Status today |
|---|---|---|
| INV-01 | No Business Object is hard-deleted; deletion is always a state change | Accepted (ADR-002), consistent with current design |
| INV-02 | Every Business Object belongs to exactly one owning Company | True for `ServiceRequest` and `WorkOrder`; **not yet true for `OperationalAsset`** — still an open code task |
| INV-03 | Workflow transitions are configurable metadata, not compiled code | Accepted in principle (ADR-001); **not yet true** in the codebase |
| INV-04 | Every material state change emits an immutable, appendable event | **Not yet true** — `AuditTrail` is a log table, not an event store |
| INV-05 | Relationships between objects are typed and configurable | **Not yet true** — today's links are single-purpose foreign keys |
| INV-06 | Closed transactional records are immutable; corrections create new, linked records | **Already true** |
| INV-07 | Company/tenant data isolation is enforced at the data layer, not only in application code | **Resolved in principle** — ADR-004 amended. Implementation still pending. |
| INV-08 | Policies never mutate data | Definitional — holds by construction in every document since the Runtime Architecture |
| INV-09 | Queries never modify state | Definitional — holds by construction; a mutating "query" is a mis-named Command |
| INV-10 | A Relationship never implies or duplicates ownership | Holds by construction — ownership is INV-02's concern exclusively |

## 0.4 Scope Boundary — What This Volume Does Not Decide

Deliberately silent on specific database technology, specific cloud vendor or per-client deployment topology, UI layout, and commercial packaging — those belong to the Software Foundation, the MVP Specification, and the Enterprise Experience Architecture respectively. Volume 0 requires only that §0.2's meta-model remain valid under whichever choices those documents make.

## 0.5 Reconciliation Against the Series

- **Universal Object Model, Runtime Architecture, Independent Review:** absorbed as of v0.2 (ADR-007) and confirmed consistent.
- **Software Foundation:** introduced the Platform Runtime layer consolidation (ADR-008) and Modular Monolith (ADR-009) — both consistent with this document, no amendment needed beyond logging them.
- **MVP Specification:** surfaced the Volume 7 naming collision, resolved by ADR-010 and superseded by ADR-011.
- **Enterprise Experience Architecture:** confirmed every UX mechanism composes existing primitives — no new primitive required, the strongest validation this meta-model has received yet.
- **Canonical Platform Language:** resolved eleven ambiguous terms and contributed INV-08–10, both folded into this revision (ADR-012).
- **Volumes 1–6 (original narrative track):** stand as historical input only, per ADR-011. Volume 4's known gaps (Asset ownership, CRM/Vendors per ADR-006) remain open if that track is ever picked up again.

## 0.6 Glossary

Capability, Module, Type, Business Object, Business Asset, Command, Relationship, Event, Policy, Workflow Definition/Instance, Company, Enterprise Group, Dimension, Identity/Principal, Context, Persona, Projection, AI Service, Attachment — each as defined in §0.2. **Deprecated or clarified terms** (full rulings in the Canonical Platform Language, Part 1): Tenant → Company; Rule → Policy; Permission → computed outcome, not stored; Automation → say which mechanism is meant; Session → narrower than Context; Service → broader than Capability.

## 0.7 Open Questions

1. **Asset ownership modeling** — still open; add an owning-Company field to the Asset entity.
2. **Event Store technology posture** — still open, a technical implementation decision.
3. **Runtime-level scaling risks** — Event Bus partitioning, independent scaling for Policy & Rules' evaluation categories (Runtime Architecture, Part 9) — remain open implementation decisions.
4. **Offline Command queuing** — named honestly as unresolved in the Enterprise Experience Architecture, Part 13; still open.

Everything else this section previously tracked has closed: ADR-004's design question, the AI-output-as-Event question, and the volume-numbering pattern, per ADR-011.

---

*End of Volume 0, v0.3. Logged as ADR-008 through ADR-012 in the ADR Log.*
