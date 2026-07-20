# Eltizam-Tech — Architecture Decision Record Log

**Consolidated, current as of 19 July 2026**
**Source:** ADR-001–003 as recorded in the prototype's Blueprint Center; ADR-004 amended and ADR-005–007 added following Volume 0, the Independent Review, the Runtime Architecture, and the Universal Object Model.

---

### ADR-001 — Metadata-Driven Platform Architecture
**Status:** Accepted · 2026-07-15
**Context:** Eltizam-Tech requires horizontal scaling across diverse verticals without compiling tenant-specific code branches.
**Decision:** All configurable business logic, form layouts, status transitions, and routing rules are represented as metadata; the core codebase stays general-purpose.
**Consequences:** Zero code branching per tenant, faster onboarding — and, per the Independent Review, not yet reflected in the current codebase, where `WorkOrderStatus`, `PriorityLevel`, and `InterfaceMode` remain compiled unions. Treat as target state, not current state.

### ADR-002 — Zero Hard Deletes Principle
**Status:** Accepted · 2026-07-15
**Decision:** No destructive delete on transactional or master data; all deletions are logical status changes.
**Consequences:** Consistent with Volume 0 INV-01 and INV-06; already correctly reflected in the current WorkOrder model.

### ADR-003 — AI-Native Ticket Intake & Auto-Routing
**Status:** Accepted · 2026-07-16
**Decision:** Server-side models parse unstructured intake and auto-determine context, priority, and dispatch.
**Consequences:** Consistent with the AI Service concept (Volume 0 §0.2) and Tier 1/2 of the AI risk framework (Independent Review, Part 7) — high-confidence auto-routing is Tier 2 behavior and needs the confidence-threshold and event-logging treatment defined there before it ships as described.

### ADR-004 — Multi-Tenant Isolation *(Amended)*
**Status:** Accepted *(amended from Under Review)* · originally 2026-07-17, amended 2026-07-19
**Original decision:** Shared database, Tenant ID columns, reinforced by programmatic Row-Level Security and query wrapper injection.
**What the amendment adds** (Runtime Architecture, Part 6): the original decision addressed data isolation but not session/authorization-context isolation. The amendment (1) makes database-*native* RLS the primary enforcement layer — not just "programmatic" rules, which left room to mean application code rather than an engine-enforced guarantee — with query wrappers as a redundant second layer rather than the only one; (2) introduces a signed, immutable execution-context object carrying Company scope through every runtime call, never re-derived per query; (3) requires every background job and scheduled task to carry one explicit, single Company context — a cross-company report becomes N single-company jobs aggregated after, never one job with mixed scope.
**Consequences:** Closes the gap Volume 0 INV-07 flagged as open. Implementation is still pending — this ADR records the decision, not its completion.

### ADR-005 — Adopt Volume 0 as Binding; Correct Sequencing
**Status:** Accepted · 2026-07-19
**Context:** Volumes 1–5 were drafted before Volume 0 existed, and the Independent Review separately found that specifying the full 12-volume meta-architecture before any real usage validates it is the platform's single largest architectural risk.
**Decision:** Volume 0 v0.2 is binding on all other volumes as of this ADR. Further volume work is sequenced narrow-first: prove the meta-model's load-bearing primitives against the CAFM vertical and the real portfolio (CIB, Hadaba, Secon, Etapa) before platformizing a second vertical, per the Independent Review's Part 9 roadmap.
**Alternatives considered:** Continue comprehensive-first design — all verticals, all deployment models — before implementation. Rejected: large fixed cost paid before any revenue or usage validation.
**Consequences:** Volumes 3–4 need revisiting once the CAFM implementation surfaces real gaps in the domain model, rather than being finalized from design reasoning alone.

### ADR-006 — Reclassify CRM and Vendors as Domain Services
**Status:** Accepted · 2026-07-19
**Context:** CRM and Vendors were listed as Shared Enterprise Services; a mall's tenant relationships and a community's homeowner relationships aren't the same shape underneath a shared label.
**Decision:** CRM and Vendors move to Domain Services (Independent Review, Part 5). A thin Party/Contact concept remains a Platform Service; vertical-specific relationship behavior lives in each Module.
**Consequences:** Volume 4 (Domain Model) needs its CRM/Vendor sections revised to match before it advances past Decision stage.

### ADR-007 — Absorb the Universal Object Model into Volume 0
**Status:** Accepted · 2026-07-19
**Context:** The Universal Object Model volume derived Type, Command, Policy, Context, and Projection as primitives Volume 0 v0.1 didn't name, and resolved Volume 0 §0.7's open question on AI output (Event-shaped, not Object-shaped).
**Decision:** Volume 0 v0.2 incorporates these primitives directly into §0.2 and closes the resolved open question. "Business Object" remains the canonical term; "Object" in the Universal Object Model volume refers to the same primitive.
**Consequences:** Volumes 7 and 9, once written, use this vocabulary from the start rather than drifting the way "Module" and "business domain" briefly did between Volume 0 and the Runtime Architecture request.

### ADR-008 — Collapse "Platform Services" and "Runtime Engine" into One Platform Runtime Layer
**Status:** Accepted · 2026-07-19
**Context:** The Software Foundation's requested seven-layer stack listed Platform Services and Runtime Engine separately; the Runtime Architecture document already defines eleven runtimes that are both.
**Decision:** One layer — Platform Runtime — per the Software Foundation, Part 1.
**Consequences:** Prevents a second, competing services layer being built beside the runtimes that already do that job.

### ADR-009 — Modular Monolith as the Starting Source Code Architecture
**Status:** Accepted · 2026-07-19
**Context:** The Software Foundation required a recommendation among Monolith / Modular Monolith / Microservices / Hybrid.
**Decision:** Modular Monolith, with Hexagonal internals and DDD-derived module boundaries, per the Software Foundation, Part 2.
**Alternatives considered:** Microservices from day one — rejected for the same reason ADR-005 rejected platformizing before proof; a service boundary is far more expensive to redraw than a package boundary once it's wrong.
**Consequences:** The folder structure in the Software Foundation, Part 2 is the actual constraint developers build inside, not a diagram.

### ADR-010 — Resolve the "Volume 7" Naming Collision
**Status:** Accepted · 2026-07-19
**Context:** A document was requested as "Volume 7," a slot Volume 0's document list reserves for a narrative Platform Architecture volume in the original Volume 1–11 track, distinct from the technical series that document actually belonged to.
**Decision:** That document shipped as the MVP Platform Specification, not Volume 7.
**Consequences:** Superseded by ADR-011, which resolves the underlying pattern rather than this one instance of it.

### ADR-011 — Retire the Numeric Volume 1–11 Scheme Except Volume 0
**Status:** Accepted · 2026-07-19
**Context:** Two numbering collisions in two documents (ADR-010, and a second collision with "Volume 8"); the original narrative Volumes 1–6 have sat untouched since before this technical series began, and Volumes 7–11 were never written in their original form.
**Decision:** Volume 0 remains numbered and binding. Every other document in this series stays named, not numbered — the convention already in practice for seven documents running.
**Consequences:** No future document needs to negotiate a slot in a scheme that's been inactive this entire series. Volumes 1–6's existing draft content stands as historical input, not as an actively maintained numbered track.

### ADR-012 — Adopt INV-08–INV-10 and Canonical Terminology Rulings into Volume 0
**Status:** Accepted · 2026-07-19
**Context:** The Canonical Platform Language document found three genuinely new invariants and eleven terms (Tenant, Rule, Permission, Role, Persona, Session, Service, Agent, Assistant, Automation, Job/Schedule/Trigger) that were either undefined or ambiguously used across the binding documents.
**Decision:** Add INV-08 (Policies never mutate data), INV-09 (Queries never modify state), and INV-10 (a Relationship never implies or duplicates ownership) to §0.3. Fold the terminology rulings into §0.6.
**Consequences:** Volume 0 moves to v0.3.
