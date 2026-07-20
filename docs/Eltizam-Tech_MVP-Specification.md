# Eltizam-Tech — MVP Platform Specification

**Chief Software Architect Assessment**
**Grounds:** Volume 0 v0.2, the Universal Object Model, the Runtime Architecture, the Independent Review, the ADR Log, and the Software Foundation — treated as binding per this document's own instruction
**Date:** 19 July 2026

**One naming issue before Part 1:** this document arrived titled "Volume 7," but Volume 0's own document list reserves Volume 7 for Platform Architecture — a narrative business-architecture volume, still in the original Volume 1–11 track, untouched since Volume 0 v0.1. Everything produced since (Independent Review, Runtime Architecture, Universal Object Model, Software Foundation, and this document) has been a separate technical series that never actually slotted into that numbering. Reusing "Volume 7" here collides with a slot that already has a defined, different purpose. Filed below as a proposed ADR rather than silently renamed. This document proceeds as the **MVP Platform Specification** — not Volume 7 — until that's resolved.

## Part 1 — Platform Scope

| Runtime | Classification | Why |
|---|---|---|
| Metadata | Mandatory | The kernel root — nothing works without it |
| Identity & Context | Mandatory | The other kernel component |
| Policy & Rules | Mandatory | Named explicitly; also the only thing that makes "reject a Command" possible at all |
| Object | Mandatory | The write path — without it there's no Business Object model to prove |
| Event Bus | Mandatory | Named explicitly as Event Runtime; the event-driven claim is unprovable without it |
| Workflow | Mandatory | Named explicitly; also the richest test of "configuration over customization" |
| Relationship | Mandatory, minimal | Named explicitly — enough to prove typed, traversable edges exist; not a full graph query engine yet |
| Projection | Mandatory, minimal | Named explicitly — Search only, enough to prove "projection, never authoritative"; Reporting and Embeddings wait |
| Notification | Mandatory, minimal | Not in your Design Principles list, but named explicitly in Part 4's flow — one channel is enough to prove events fan out |
| AI | Mandatory, Tier 1 only | Named explicitly, and already scoped by you to Tier 1 |
| Scheduler | Phase 2 | Nothing in Part 4's flow is time-triggered; no MVP scenario needs it |
| Integration | Phase 2 | Needs a stable internal API surface (Part 6) to exist first; not required to prove the architecture internally |
| AI Tier 2/3 | Phase 2 / Phase 3 | Independent Review's own risk tiering — Tier 2 needs production trust in Tier 1 first, Tier 3 needs both |
| SDK / Extension layer | Phase 3 | Nothing to extend yet |

Two small corrections against your own lists: **Notification** is missing from the Design Principles list but required by Part 4's flow; **Scheduler** and **Integration** appear in neither the principles nor Part 4 — both correctly excluded rather than assumed necessary.

## Part 2 — Kernel

Your example list conflates "kernel" with "everything mandatory for MVP" — worth separating on purpose, the way NT and Linux both jealously guard kernel scope against exactly this drift. Object, Event, Policy, Relationship, and Projection Managers are all Mandatory per Part 1 — none of them is kernel. They depend on the kernel; the kernel depends on nothing they provide.

**The kernel is two things: Metadata Runtime, and Identity & Context.** Metadata is the true root — it depends on nothing. Identity depends on exactly one thing, Metadata itself, and nothing else; that's as close to kernel as anything besides the root can get. Everything else in Part 1's Mandatory list is Tier 1 or later, built *on* the kernel, never inside it.

**What must never depend on anything else:** Metadata Runtime, without exception. If a future feature ever needs Metadata to know about a Business Object, a Workflow state, or a Company, something has been designed backwards.

## Part 3 — First Business Object

**Work Order.** Not Asset, not Service Request — three concrete reasons: it has the richest workflow of the three (six states, not a simple active/inactive lifecycle), stress-testing the Workflow Runtime hardest; its full end-to-end pipeline is already designed, not just scoped, in the Runtime Architecture document's worked example; and it naturally requires a minimal Asset stub and an optional Relationship to Service Request, forcing just enough of the graph to exist without building out either object in full.

**Metadata required:**
- **Type:** the mandatory envelope (owning Company, effective dates, version, lifecycle state) plus title, description, category (corrective/preventive), assignedTeam, scheduledDate, completionNotes
- **Workflow Definition:** Open → Assigned → In Progress → Technician Completion → Supervisor Review → Closed, with guards — Technician Completion requires `completionNotes` populated; Supervisor Review → Closed requires the Supervisor Policy check
- **Relationship types:** `WorkOrder TARGETS Asset`, `WorkOrder ORIGINATES_FROM ServiceRequest` (optional), `WorkOrder LINKED_TO WorkOrder` (the immutable-close/relink pattern, INV-06)
- **Policy:** who creates (any authenticated actor in the owning Company), who transitions each state, who views
- **AI Context Projection:** title + description text, feeding Tier 1 category/priority suggestion

A bare-bones Asset Type — envelope plus name and category, nothing more — is the one unavoidable companion, purely so Work Order has something real to target.

## Part 4 — First End-to-End Flow

Your example flow is, almost exactly, the worked example already designed in the Runtime Architecture document — reused here rather than redesigned, which is the point of treating that document as binding:

Create Work Order → **Policy & Rules** validates → **Identity/Context** confirms Company-scoped authorization → **Object Runtime** commits → **Event Bus** publishes `WorkOrderCreated` → **Workflow Runtime** instantiates the Instance in `Open` → in parallel: **Projection** indexes it, **Notification** alerts the assigned team, **AI Runtime** (Tier 1) evaluates and publishes its own `AIRecommendationIssued` event → both events feed the **Audit** view (a read, not a separate store) and the **Search** index.

This is the platform acceptance test, directly — see Part 8.

## Part 5 — First Metadata Designers

**Type Designer, Workflow Designer, Policy Designer, Relationship Designer.** These four cover everything Part 3 requires. The other four wait: **Form Designer** — a default form generates from the Type definition without a dedicated tool yet; **Dashboard Designer** — one fixed MVP dashboard proves the Projection pattern without a builder; **Prompt Designer** — Tier 1 AI runs on one hardcoded prompt template; **API Designer** — see Part 6, the MVP surface doesn't need per-Type authoring at all.

## Part 6 — First API Surface

The design decision that matters most here: **no per-Type endpoints.** `/workorders`, `/assets` as distinct routes means handwriting an endpoint per Type, contradicting "auto-generated from metadata" before the MVP even ships. Everything is generic, parameterized by Type:

| Surface | Contract | Notes |
|---|---|---|
| Commands | `POST /commands/{type}` | One generic endpoint; Policy & Rules decides what's actually allowed |
| Queries | `GET /objects/{type}/{id}`, `GET /objects/{type}?filter=` | Same genericity |
| Metadata | `GET /metadata/{type}` | Lets any client discover schema, workflow, and policy dynamically |
| Identity | `POST /auth/login`, `GET /context` | Resolves the execution Context, per the ADR-004 amendment |
| Relationships | `GET /objects/{type}/{id}/relationships` | Traversal, not a separate graph query language yet |
| Events | `GET /events?objectId=` | The audit view |
| Search | `GET /search?q=` | Queries the Projection layer only |
| AI | `POST /ai/recommend` | Tier 1 scope only |

## Part 7 — Bootstrap Data

One Company (the first tenant), a minimal role set (Technician, Dispatcher, Supervisor, Admin), the Work Order Workflow Template, the three Relationship types from Part 3, and the Policy rules from Part 3. **Dimensions are deliberately empty at bootstrap** — nothing in this MVP's scope needs multi-dimensional tagging yet, and preloading dimensions nobody's using is exactly the unearned genericity the Universal Object Model's Part 8 warned against.

## Part 8 — Platform Acceptance Tests

| Criterion | Concrete test |
|---|---|
| Multi-company isolation | Work Orders created under two Company contexts; a query under Company A never returns Company B's records, verified against native RLS, not just application code |
| Metadata versioning | Publish a new Workflow Definition version; in-flight Instances keep running on the old version, new Instances use the new one |
| Workflow execution | All six states reachable in order; an out-of-order transition (Open → Closed directly) is rejected by Policy & Rules |
| Event generation | Every transition produces exactly one event; replaying a Work Order's event stream reconstructs its current state exactly |
| Object versioning | No row is ever mutated in place, verified at the storage layer, not just asserted in code |
| Relationship traversal | Querying an Asset's relationships returns every Work Order targeting it, and the reverse |
| Search indexing | A new Work Order becomes searchable within a defined latency window of its creation event |
| AI recommendation | A submitted Work Order produces an `AIRecommendationIssued` event with a confidence score, without mutating the Work Order directly |
| Policy enforcement | An actor without the Supervisor role attempting Supervisor Review → Closed is rejected — and the rejection is itself auditable as a denial, distinct from a state-change event, since Commands can be rejected but Events never are |

## Part 9 — What Must Wait

Mobile apps, Marketplace, Billing, Advanced AI Agents, Plugin Marketplace, Multi-region deployment, BI, Digital Twin, and IoT all wait for the same reason: none tests whether the *architecture* works, only whether more has been built on top of it. Two more join from the documents already in hand: **Scheduler and Integration Runtime** (Part 1) — no MVP scenario is time-triggered or externally sourced — and the **Extension/SDK layer** (Software Foundation, Part 8) — nothing stable exists yet worth extending. Delaying all of them keeps the MVP's job singular: prove the eleven-runtime architecture holds under one real, complete, narrow business scenario.

## Part 10 — Implementation Roadmap

- **Week 1:** Kernel — Metadata Runtime, Identity & Context.
- **Week 2:** Object Runtime with the full envelope; Type Designer live; Work Order and Asset Types authored.
- **Week 3:** Event Bus, Policy & Rules, Workflow Runtime; the six-state Work Order workflow live.
- **Month 2:** Relationship Runtime (minimal), Projection Runtime (Search only), Notification (one channel). Part 4's flow works end to end except AI.
- **Month 3:** AI Runtime, Tier 1. Part 4's flow complete. Part 8's acceptance tests all passing — **MVP done.**
- **Quarter 2:** Harden against whatever the acceptance tests exposed; begin real validation against one Eltizam Egypt contract, per the Software Foundation's Part 10.
- **Quarter 3:** Second real Type — most likely Service Request, given its existing relationship to Work Order — the first evidence of whether the architecture holds for more than one Type, not just one.

---

**Proposed ADR-010 — Resolve the Volume 7 naming collision.** Context: this document was requested as "Volume 7," a slot Volume 0's document list already reserves for a narrative Platform Architecture volume in the original Volume 1–11 track — untouched since Volume 0 v0.1 and distinct from the technical series this document belongs to. Decision: this document ships as the MVP Platform Specification, not Volume 7; the original Volume 7 slot stays open until it's either written on its own terms or formally retired in favor of this technical series. Consequences: the Blueprint currently has two parallel tracks — the original narrative volumes and this technical series — and that split is worth a deliberate decision rather than an accident of naming, the next time either track is picked up.

---

*Consistent with Volume 0 v0.2, the Universal Object Model, the Runtime Architecture, the Independent Review, the ADR Log, and the Software Foundation. ADR-008, ADR-009, and now ADR-010 remain proposed, not yet formalized.*
