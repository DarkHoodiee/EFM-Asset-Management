# Eltizam-Tech — Universal Object Model

**Chief Platform Architect Assessment**
**Grounds:** Volume 0, the Independent Review, and the Runtime Architecture
**Date:** 19 July 2026

## Part 1 — Universal Object Taxonomy

Running each concept through "what category of thing is this" rather than "what is this" sorts your list into four categories, not one — the honest answer to "can everything be one model" is *almost*, and the exceptions matter more than the rule.

**Category 1 — Object** (durable identity, one owner, a lifecycle, versioned on every change): Asset, Work Order, Service Request, Contract, Vendor, Building, Space, Inspection, Reservation, Visitor, Incident, Project, Inventory Item, Company. Fourteen names, one underlying kind of thing. Building and Space don't need their own model either — "contains" is a Relationship, not a reason to invent a spatial object type.

Two findings worth naming explicitly, since they cut against intuition: **Asset and Inventory Item are arguably the same Object with one field different** (a durable/consumable flag) — not two categories pretending to be one, genuinely one. And **Company is an Object too**, which raises a real question: does Company need an owning Company? No — it's the one Object type allowed to be its own root, the same way Kubernetes lets a `Namespace` exist without being inside another namespace.

**Category 2 — Event** (immutable, point-in-time, no lifecycle of its own — a new fact is a new Event, never a revision of an old one): **AI Recommendation** belongs here, not in Category 1. It doesn't get versioned or reopened — a changed recommendation is a second event, consistent with `AIRecommendationIssued` from the Runtime Architecture document. This is the one item on your list that isn't secretly an Object.

**Category 3 — Identity/Principal** (the actor, not the subject): **Person** splits in two, and conflating the halves is a real risk, not a modeling nicety. Person-as-record (a tenant, a contact, someone logged for access control) is a plain Object. Person-as-User — someone who authenticates and takes actions — needs a distinct Identity/Principal concept, because it's the thing every Event's `actor` field points to and every Permissions check resolves against. Salesforce learned this the hard way and still carries the seam between User and Contact/Person Account. Build the seam in on purpose rather than discovering it later.

**Category 4 — Blob/Payload reference**: **Document** metadata (owner, version, relationships, lifecycle) is a plain Object. The file bytes are not — they're an opaque, potentially large payload that belongs in object storage, referenced by ID, never crammed into the same versioned, queryable store as everything else. Kubernetes draws the identical line between a small API object and the container image or volume data it merely references.

## Part 2 — Object Envelope

Most of the list you gave splits into three tiers, not one flat envelope — treating all of it as "stored fields on every object" is how you end up with a bloated, mostly-null schema.

**Tier 1 — mandatory, stored fields** (the actual kernel header, the direct equivalent of Kubernetes' `metadata` block or NT's `OBJECT_HEADER`): Object ID, Object Type, Owning Company *(one exception — platform-level metadata definitions are owned by the platform, not a Company)*, Effective Dates, Version, Lifecycle State.

**Tier 2 — universal capability, not universal population**: Relationships, Tags/Dimensions — every Object *can* carry these; most instances will carry few.

**Tier 3 — computed, never stored on the object at all**:
- **Permissions** — a function of (actor, object type, owning Company, Dimension tags, current policy), evaluated at access time. Storing a permissions field on the object itself would make it stale the moment policy changes.
- **Audit / Events** — not fields; the object's Event stream references the object, the object doesn't contain the events. Already established in the Runtime Architecture: Audit is a read view, not a table.
- **AI Context / Search Metadata** — derived from the object plus its Type's metadata definition (which fields matter, which relationships matter), rebuilt on demand or on a projection cadence, never a pre-baked blob sitting on the record.

**Attachments, Comments, and Activities don't belong in the envelope at all.** Each is better modeled as its own Object — `Attachment`, `Comment` — related to the subject via the Relationship Engine, the same pattern as everything else. A hardwired `comments: Comment[]` field on every object type would duplicate machinery the platform already has. Activities collapses into the same read-view-over-events pattern as Audit — it doesn't need its own mechanism, only its own UI framing.

## Part 3 — Object Behaviors

Data, Metadata, Behavior, and Runtime are genuinely different things, with one recursive wrinkle: **metadata is itself data** — a Workflow Definition or a field schema is stored as an instance of a `Type` Object, following the same model as everything else. The type system isn't outside the ontology; it's made of the same material.

**Can behavior itself be metadata? Partially, and knowing where the line is matters more than the yes.** Declarative behavior — validation conditions, workflow transition guards, field formulas — is metadata, interpreted by a generic runtime, exactly as Part 3 of the Runtime Architecture document describes. Arbitrary behavior — a genuinely novel calculation, a call to an external system — cannot be fully captured this way without your metadata language quietly becoming a second, worse, unversioned programming language. That's a well-documented failure mode in low-code platforms generally, not a hypothetical one. It's exactly why the Runtime Architecture's Extension Model keeps a sandboxed scripting escape hatch rather than pretending everything is declarable.

Workflows, AI capabilities, and permissions can all be attached generically — each already has a runtime designed to consume metadata rather than bespoke code (Workflow Runtime, AI Context Builder, Permissions Runtime). Every object becomes versioned and auditable automatically, with no opt-in, because both are consequences of going through the Object Runtime and Event Bus at all. Searchable and AI-enabled are opt-in *configuration*, not opt-in *code* — a metadata declaration of which fields to index or include in the AI Context Projection, nothing more.

## Part 4 — Object Composition

Composition, clearly, and not as a stylistic preference — it's the direct consequence of already having a Relationship Engine. A Work Order's Tasks aren't a nested sub-structure; they're their own `Task` Objects related via a `PartOf` relationship, the identical pattern used for Comments in Part 2. Inheritance hierarchies break the moment a real concept needs traits from two lines at once — a Reservation that's both schedulable and billable doesn't fit cleanly under a single parent. Relationships don't have that problem; an Object can participate in as many relationship types as reality requires.

**The honest trade-off:** composition means more relationship traversals at read time. Assembling "everything about this Work Order" now means querying several related Objects instead of reading one row with everything embedded. That's a real cost, not a free win — it needs the Projection layer (Part 5) to pre-assemble common views, or reads get slow exactly where the platform most needs to feel fast.

## Part 5 — Platform Minimalism

Derived from Parts 1–4 rather than starting from your example list — it overlaps in places and diverges in two I think matter:

1. **Object** — durable, identified, owned, versioned, has a lifecycle state
2. **Type** — the metadata definition of an Object category; itself stored as an Object
3. **Event** — an immutable fact referencing the Object(s) it concerns
4. **Command** — a *request* to change state, distinct from the Event that records it happened; a Command can be rejected, an Event never is
5. **Relationship** — a typed edge between two Objects
6. **Dimension** — a classification axis an Object can be tagged along
7. **Policy** — a declarative condition evaluated against a Context; covers validation, business rules, and access in one primitive
8. **Workflow** (Definition + Instance) — a configurable state machine bound to a Type
9. **Identity/Principal** — the actor a Context and every Event's `actor` field resolves to
10. **Context** — the request-scoped, immutable bundle of Identity, Company scope, and session that every Command and Policy evaluation runs inside
11. **Projection** — a derived, rebuildable view over Events and Objects; Search, Reporting, and the Embedding Store are all instances of this one primitive, not three
12. **Attachment** — a reference to externally-stored binary payload

Twelve, comfortably inside your range. Two divergences from your own example list, on purpose: I dropped **Capability** — it's a packaging/deployment concept from Volume 0, not a data-ontology primitive, and keeping it here would blur two different kinds of "primitive." I added **Context** — everything above runs inside one, and nothing in your example list named it, which is exactly the kind of gap this exercise is supposed to surface.

## Part 6 — What Should Never Become Generic

- **Identity and authentication internals.** Login credentials, session tokens, password handling need hardened, deliberately non-configurable code, reviewed by people who do only that. Making this "just another Object type" a tenant admin can reshape via metadata turns your biggest attack surface into your most flexible one — precisely backwards.
- **The Object Runtime's transactional write path and the Event Bus's append-only guarantee.** These are the two invariants everything else in every document so far depends on. No metadata setting should ever be able to say "skip publishing an event for this Type" — that's not a customization, it's a silent hole in the audit trail, forever.
- **Financial posting logic**, given the "financial boundaries never cross automatically" principle already in Volume 0. Errors here are expensive and only correctable by new compensating entries under "no hard deletes" — this is a place to accept less flexibility for more rigidity, on purpose.
- **Raw binary payload storage**, per Part 1 — belongs in object storage, not the universal model, no matter how tempting it is to keep everything in one system for consistency's sake.

## Part 7 — Lessons from Existing Platforms

| Platform | Got right | Would avoid |
|---|---|---|
| **Salesforce** | The `sObject` model is the strongest existing proof that one schema-driven Object model scales to enormous, heterogeneous businesses | Even Salesforce needed a separate Platform Event type for fire-and-forget facts and split User from Contact — validates Categories 1–3 above rather than contradicting them |
| **ServiceNow** | The Table API extends the same pattern to IT service management cleanly; `sysevent` is explicitly not a full table-with-lifecycle | Confirms Event as its own category, not a special-cased Object |
| **Kubernetes** | `apiVersion/kind/metadata/spec/status` is the cleanest production-proven version of exactly the envelope in Part 2 | Its own `Event` resource is deliberately short-lived and garbage-collected — Kubernetes doesn't try to make Events durable Objects either, worth taking as direct confirmation |
| **Windows NT Object Manager** | The common `OBJECT_HEADER` plus a per-type dispatch table is the oldest working version of "universal envelope, type-specific behavior" in production computing — the actual ancestor of what Part 2 proposes | Kernel-level genericity was earned by decades of hardening; don't assume application-level genericity is free just because the pattern is old and proven elsewhere |
| **Microsoft Dynamics (Dataverse)** | The Common Data Model — standard entities shared across Sales, Service, and Field Service apps — is direct precedent for CAFM, Property, and Community sharing one entity model rather than three | Worth studying specifically because it's the closest existing analogue to your actual situation: several vertical apps, one underlying platform |
| **SAP** | Decades of proven, deeply optimized industry-specific data models | The rigidity of that approach is exactly why SAP itself moved toward BTP and a metadata-driven Cloud Application Programming model — a cautionary tale that argues *for* the direction already chosen, not against it |

## Part 8 — Critical Review

The real danger isn't the universal model — it's pushing genericity down to the wrong layer. **The classic failure is Entity-Attribute-Value at the database level**: one giant Object/Attribute/Value table instead of type-specific physical structures generated from metadata. EAV kills query performance and makes the database opaque to anyone who isn't the platform itself. The right answer is genericity at the *conceptual and API layer*, with the storage layer allowed to stay as structured as it needs underneath — the same way Kubernetes' universal API doesn't mean etcd stores one undifferentiated blob.

**Warning signs it's time to stop abstracting:**
- Explaining a simple business concept requires explaining the abstraction first. If a facilities supervisor can't understand "what is a Work Order" without first learning what an Object, a Type, and a Relationship are, the abstraction is now costing more than it saves.
- A common, simple read requires assembling many small related Objects. Composition (Part 4) has a real cost; past a certain point it needs to be paid back with Projections, not more decomposition.
- Generic machinery is being built for a problem with exactly one real instance. Genericity should be earned by at least two or three concrete cases — the same "rule of three" already used in the Independent Review for Platform Capabilities — not built in advance for a hypothetical third vertical.

**When to stop:** when the engineering cost of the next layer of abstraction exceeds the value of the flexibility it buys for the cases that actually exist today — not the cases imagined for year five. Everything in Part 6 is where that line has already been crossed on purpose.

---

*Consistent with Volume 0, the Independent Review, and the Runtime Architecture. The Blueprint Center's own `BlueprintVolume` and `ArchitectureDecisionRecord` types in the current prototype are, unintentionally, a small working proof of Category 1 — identity, lifecycle stage, relationships to a review process — built before this ontology existed to name it.*
