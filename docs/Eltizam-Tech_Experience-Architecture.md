# Eltizam-Tech — Enterprise Experience Architecture (EXA)

**Chief Experience Architect Assessment**
**Grounds:** all six binding documents — Volume 0 v0.2, the Universal Object Model, the Runtime Architecture, the Independent Review, the ADR Log, the Software Foundation, and the MVP Specification
**Date:** 19 July 2026

This is, unlike the last document, exactly where it belongs — Volume 0's own document list names this Volume 10, and nothing else has claimed that slot. No collision to flag this time. What follows builds directly on Software Foundation Part 6, which already sketched Workspace/Context/Command Palette/Search/AI/Notifications — this document is that sketch, taken seriously, not redone.

**One closing fact worth stating up front rather than at the end: nothing here required a new primitive.** Every mechanism below is a composition of Object, Type, Event, Command, Relationship, Policy, Context, and Projection — the twelve from the Universal Object Model. That's the actual test of whether that document's minimal set was right, and it held under fifteen parts of UX pressure.

## Part 1 — Experience Philosophy

Each principle, made concrete rather than left as a platitude — and the real tension it carries:

| Principle | What it means here | The tension |
|---|---|---|
| Object-centric | Already the platform's founding idea — "fix the chiller," not "open the Work Order module" (the original handover). Confirmed, not invented here. | — |
| Context-driven work | Work is organized around whatever Object currently has focus, not around a menu tree | — |
| Progressive disclosure | Which fields/relationships are "primary" vs. "secondary" is Type metadata, not a fixed UI rule | Metadata authors can get this wrong per-Type; there's no global guarantee, only a convention |
| Cognitive load reduction | Fewer things on screen by default | Directly in tension with Explainability — showing AI reasoning adds information on purpose. Both can't be maximized at once; explainability wins when they conflict |
| AI as collaborator | AI suggests via the same Command surface a human uses | Only true if the UI visibly distinguishes Tier 1/2/3 (Part 11) — collaboration and autonomy need to look different, or trust erodes |
| Explainability | Decision Trace (Runtime Architecture, Part 7) surfaced in the UI, not a new mechanism | — |
| Consistency | The same primitives (Part 12) behave identically everywhere — not that every screen looks the same | Consistency of composition, not uniformity of content |
| Predictability | Every action is a named, discoverable Command — never a hidden gesture | — |
| Discoverability | Command Palette and Search, unified (Part 8) | — |

## Part 2 — Mental Model

The example chain — Workspace → Context → Objects → Relationships → Commands → Timeline → Knowledge → AI — treats these as sequential steps. They aren't; nobody moves through eight stages to get work done. **The right model is a single Object at the center, with everything else radiating from it:**

```
                 Relationships
                       |
   Timeline —— [ OBJECT ] —— Commands
                       |
              AI Insights / Documents
```

Workspace and Context aren't steps in this model at all — they're the *lens* (which Objects, filtered how) through which a Persona currently views this structure. This is why Part 6 is correctly flagged as the most important section: if the mental model is object-centered, the object experience *is* the platform's experience, and everything else — navigation, search, dashboards — is just different ways of arriving at or arranging around one.

## Part 3 — Navigation Architecture

| Concept | Mechanism |
|---|---|
| Global navigation | Command Palette + universal Search — one surface, not a menu tree (Part 8) |
| Workspace navigation | Persona-scoped default filtering over Objects, per Part 4 |
| Context switching | Following a Relationship — graph traversal, not "leaving" one module for another |
| Company switching | A new execution Context (ADR-004 amendment) — architecturally a new session even where the UI feels seamless |
| Cross-domain navigation | Identical to context switching — there's no "domain" boundary at the navigation layer, only Relationships that happen to cross Modules |
| Deep linking | Free — every Object's ID is a stable, permanent address |
| Recent history | A Projection over the user's own focus events — not a bespoke feature |
| Favorites | A Relationship type, `Person FAVORITES Object` — not a new mechanism |
| Universal navigation | Same as global navigation, above |
| Keyboard-first | A requirement threading through the Command Palette, not a separate mode |

Worth noting explicitly: Recent History and Favorites needed no new architecture — Relationship and Projection already covered them. That's the primitive set working as intended.

## Part 4 — Workspaces

A Workspace is a Persona's default lens: which Object Types are primary, which Dimension filters apply by default, which Commands surface first. Facility Manager, Technician, Property Manager, Community Manager, Executive, Finance, Security, and Customer all share the *identical* underlying structure — Object Card, Timeline, Command Palette, Search (Part 12) — and differ only in configuration, never in mechanism. Personalization is the same axis pushed further: a user's own saved filters and Favorites on top of their Persona's defaults. Nothing here is Workspace-specific code; it's all Type/Policy/Dimension configuration scoped by Persona.

## Part 5 — Context

Two things share the word "Context" across the binding documents, and keeping them distinct matters: the **execution Context** (Identity, Company scope, session — ADR-004) governs authorization; the **experience Context** — which Object currently has focus — governs what's on screen. The second always lives inside the first; Permissions filters what experience Context *can* contain, never the reverse.

- **Created:** whenever a user focuses an Object, a Search result, or a Notification.
- **Preserved:** not through dedicated storage — it's reconstructable from the Recent-history Projection (Part 3) plus current focus. No new persistence mechanism needed.
- **Transferred:** a deep link (Part 3) carries Context between sessions; the receiving execution Context determines what actually loads.
- **AI consumption:** exactly the Context Builder (Runtime Architecture, Part 7) — AI sees what's currently focused, scoped by the same execution Context, nothing more.
- **Survival through navigation:** persists across drill-downs (following a Relationship); resets on Company switch, per Part 3.
- **Visual appearance:** a persistent Context Panel (Part 12), always visible, never a modal that can silently disappear.

## Part 6 — Object Experience

The most consequential section, and it resolves directly from the envelope work already done in the Universal Object Model — restated here in UX terms rather than re-derived:

| Tier | Elements | Why |
|---|---|---|
| **Always renders, every Type, no exceptions** | Identity, Status (Lifecycle State), Ownership | These are the mandatory stored fields (Universal Object Model, Part 2, Tier 1) |
| **Always available as a capability, populated or not** | Timeline, Relationships, Documents, Activity, Related Objects, History, AI Insights | All derived from the Event stream or Relationship graph — always queryable, even at zero |
| **Metadata-driven, genuinely optional per Type** | Metrics, Commands | Which numbers headline and which Commands are offered is Workflow/Policy configuration, not universal |

One item on your list doesn't belong as a universal field: **"Health."** An Asset's condition is meaningful; an Invoice or a Permit doesn't have a "health" in any real sense, and forcing the concept onto every Type produces an empty, decorative field on most of them. Health is a Metrics-tier concept for the Types where it's actually meaningful — not a universal element.

**"Every object should feel like one living entity" is achieved by consistency of composition, not sameness of content** — every Object, regardless of Type, renders through the same primitive assembly (Object Card as summary, Inspector Panel as full detail, Timeline and Relationship Graph as attached panels). Thousands of developers building thousands of Types still produce one coherent system because they're all composing the same seven or eight primitives (Part 12), never inventing new ones per Type.

## Part 7 — Commands

Extending the Command primitive (Universal Object Model, Part 5) into its UX surface:

- **Quick Actions** — the subset of a Type's Commands surfaced directly on its Object Card; a metadata choice, not a separate mechanism.
- **Bulk Commands** — the same Command, issued once per selected Object, each independently validated by Policy. Not an all-or-nothing transaction that bypasses per-object checks.
- **Context Commands** — Policy evaluation, surfaced: only Commands valid for this Object's current state and this actor's permissions appear at all.
- **AI-generated Commands** — a pre-filled, suggested Command. Accepting it re-enters the normal pipeline exactly like a human-issued one — no special back door, visible in the UI as the same Command a human could have typed.
- **Command History** — the Event stream, filtered to successful Commands. Not a new store.
- **Undo** — doesn't exist in the traditional sense, and the UX shouldn't promise it does. Under "no hard deletes, immutable events," undoing means issuing a new, compensating Command — a new Event, never an erasure of the old one. Get this framing right now, or someone eventually ships a button that can't do what it says.
- **Approvals** — a Human Approval Workflow Definition (Runtime Architecture, Part 7), not a separate Command category.
- **Safety** — high-consequence Commands get a confirmation step regardless of whether the actor is human or AI. The Tier framework (Part 11) isn't really about AI — it's about consequence level, and AI just needed it named first.
- **Permissions/Failures** — a rejected Command returns a structured reason, and the rejection itself is auditable, distinct from any Event, since Commands can fail and Events never do.

## Part 8 — Search & Discovery

Eight items in your list, one Projection layer underneath all of them:

| Mode | What it actually queries |
|---|---|
| Universal / Contextual | Full-text over the Projection index, optionally pre-scoped by current Context |
| Semantic | The Embedding Store Projection |
| Graph / Relationship traversal | The Relationship Runtime directly — a query strategy, not a separate search system |
| Saved | A `SavedSearch` Object Type — reuses Type and Policy, not a new mechanism |
| AI | Natural language translated by the AI Runtime into a structured query against the same Projection layer |
| Search as Navigation | A result *is* a destination — clicking it is a Context-focus event, no separate results-page architecture |
| Search as Command | Deliberately unified with the Command Palette — one input surface; typing resolves to either a query or a Command depending on intent, not two competing UIs |

## Part 9 — Dashboards

A Dashboard is a saved arrangement of Widgets (Part 12); a Widget is a Projection rendered in a particular visual form. That's the entire mechanism. Adaptive, Metadata-driven, Context-aware, Workspace, Personal, Operational, and Executive dashboards differ only in which Widgets and layout are configured — stored as a `Dashboard` Type, governed by the same Policy engine as everything else, not a bespoke subsystem.

## Part 10 — Notifications & Tasks

**One system, not several — the same consolidation instinct that unified Rules/Validation/Policy at the runtime layer applies here.** Notification, Task, Approval, Mention, Alert, Escalation, and an AI Recommendation surfaced to a person are all the same underlying thing: an Event this Persona needs to be aware of, carrying an urgency level and an optional required Command. What differs is metadata on the item — urgency, whether a response Command is required, whether it's been acted on — not the mechanism. Call it one **Attention Feed**, not seven systems that happen to look similar.

## Part 11 — AI Experience

Built directly on the AI Runtime (Runtime Architecture, Part 7) and the Tier 1/2/3 risk framework (Independent Review, Part 7) — this section is the UX contract for what already exists architecturally, not a new design:

- **Ambient, context-aware** — available from any focused Object, scoped by the Context Builder to exactly what's in view. No separate "AI mode."
- **Explainable, transparent, trustworthy** — all three are the same requirement: Decision Trace, made visible, not a new mechanism.
- **Predictive / Collaborative / Autonomous** — map directly to Tier 1/2/3, and the UI *must* visually differentiate them. A Tier 3 autonomous action needs to look and carry different weight than a Tier 1 suggestion, or the distinction that makes the architecture safe becomes invisible to the person relying on it.
- **Human override** — any AI-suggested Command is editable before it enters the pipeline; the human always sees the actual Command that will run, never an abstracted "AI did something."
- **Approval workflows** — the same Human Approval mechanism as Part 7, not a separate AI-specific one.
- **Learning** — worth being honest here rather than promising more than the architecture supports: model improvement over time is a Model Router/Model Management concern, explicitly outside Volume 0 §0.4's scope. The Experience layer can show *which* model version acted, from Decision Trace — it shouldn't promise "the AI learns from you" as a UX feature, because that's not what's architected.
- **Memory** — Conversation Memory, scoped per execution Context, never cross-Company. Visibly scoped and resettable in the UI, not an opaque black box.
- **Conversation continuity** — an AI conversation is itself a form of Context, subject to the same survival rules as Part 5.
- **Command generation** — AI proposes, never executes silently. Same guarantee as Human override, restated for emphasis because it's the one that matters most for trust.
- **Risk levels** — Tier 1/2/3, in user-facing language if useful ("Suggests / Acts with confirmation / Acts on its own"), same mechanism underneath.
- **AI Personas** — not a new primitive. An AI Persona is a named configuration of which Prompt Registry template and which Tool Registry subset is active for a given Context — "Maintenance Advisor" vs. "Compliance Reviewer" are configurations, not new architecture.

## Part 12 — Enterprise Design System

Seventeen names in your list; a few are the same primitive twice, worth consolidating rather than building in duplicate:

| Primitive | What it is | Note |
|---|---|---|
| Object Card | Summary view of one Object | The unit everything else composes around |
| Inspector Panel | Full detail view of one Object | Contains the Property Grid — not a separate primitive |
| Property Grid | Raw field editor | A sub-component of Inspector Panel |
| Timeline / Activity Feed | The Event stream for an Object, rendered as a list | Same primitive, two names — pick one |
| Relationship Graph | Visual traversal of an Object's edges | — |
| Context Panel | Persistent surface showing current focus | Part 5 |
| Command Palette / Search Panel | One unified input surface | Part 8 |
| Widget | A single Projection, rendered | Part 9 |
| Dashboard | A saved arrangement of Widgets | Part 9 |
| Knowledge Panel | Documents + related articles + AI-surfaced history | A curated composition of Attachments, Relationships, and Projection — not a new stored primitive |
| AI Panel | Ambient AI surfaced for the current Context | Part 11 |
| Modal / Drawer / Wizard | Interaction shells for focused tasks | Layout patterns, not data primitives — they can wrap any of the above |

Nine real primitives, not seventeen, once the duplicates are named once.

## Part 13 — Accessibility

RTL isn't a checkbox item here — it's first-class given where this platform actually operates, not a generic global-software concern:

| Concern | Architectural implication |
|---|---|
| RTL support | First-class, not optional, given the primary operating region — every primitive in Part 12 needs to work mirrored, not patched afterward |
| Keyboard-first | The Command Palette (Part 8) is the primary interaction model, not an accessibility add-on |
| Screen readers, color independence | Status and Lifecycle State (Part 6) must never be conveyed by color alone — they're Type metadata with a name, always renderable as text |
| Localization | Metadata field labels and Workflow state names need translation as first-class metadata properties, not hardcoded strings |
| Large datasets, high-density information | The Projection layer needs pagination/virtualization designed in from Part 9, not retrofitted once dashboards get slow |
| Offline | The honest answer: genuinely hard, not a checkbox. Queuing Commands locally means they can still be rejected once synced — the UX has to handle "this failed after you thought it succeeded," which is a real design problem, not solved by this document |
| Touch / Desktop / Tablet / Mobile | Same primitives (Part 12) across all four — density and input method adapt; the object model underneath never does |

## Part 14 — Anti-Patterns

Each one prevented by a decision already made elsewhere in this document, not just declared undesirable:

| Anti-pattern | Prevented by |
|---|---|
| Module explosion | Object-centric navigation (Part 2) — there's no module to explode |
| Navigation overload | One Command Palette / Search surface (Part 3, 8), not a growing menu tree |
| Click-heavy workflows | Quick Actions and Bulk Commands (Part 7) |
| Duplicate information | Relationships instead of copied fields — the Universal Object Model's own discipline |
| Hidden actions | Every action is a discoverable Command (Part 7); nothing exists as an undiscoverable gesture |
| AI that interrupts | Ambient, not modal (Part 11) — AI surfaces in the Context Panel, never forces focus away from what the user is doing |
| Context loss | The survival rules in Part 5 |
| Dashboard sprawl | Dashboards are lightweight Widget compositions (Part 9), not bespoke-built pages that accumulate |

## Part 15 — Experience Acceptance Criteria

Methodology, not invented numbers, per the instruction:

| Criterion | How it's measured |
|---|---|
| Clicks for common tasks | Commands-to-completion for the MVP Specification's canonical Work Order flow, tracked over time — not a fixed target asserted up front |
| Search success rate | % of searches ending in a Context-focus click within a defined window, without reformulation |
| Time to locate an Object | Elapsed time from Search/Palette invocation to Context focus |
| Context preservation | Binary pass/fail: does navigating away and back restore the same Context — an architectural test, not a subjective review |
| Navigation consistency | Do the same primitives (Part 12) render identically across every Type — a shared-component test, not a design review opinion |
| Command discoverability | % of Commands found via Palette/Quick Actions vs. requiring documentation, from usage analytics |
| AI usefulness | Acceptance rate of AI-suggested Commands — measurable for free, since every suggestion and its accept/reject outcome is already an Event by architecture |
| Cross-domain consistency | A design-review checklist item: did this Type reuse Part 12 primitives, or invent new ones — evaluated at Type-registration time, not after the fact |

---

*Consistent with all six binding documents. No amendment to Volume 0 required — every mechanism above composes existing primitives rather than introducing new ones.*
