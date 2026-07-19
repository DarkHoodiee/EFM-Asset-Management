# Eltizam-Tech: AI-Native Enterprise Operations Platform
## Architecture & Design Specification (Foundation Milestone)

---

## 1. Requirements Analysis
Eltizam-Tech is a multi-tenant, federated, AI-native Enterprise Operations Platform designed for a 15+ year lifecycle. It acts as the unified system of record and engagement across CAFM, Enterprise Asset Management (EAM), Property Management, Community Management, and Mall Management.

### Key Constraints & Mandates:
- **Zero Hardcoding**: All business rules, hierarchies, workflows, forms, terminology, notifications, and relationships must be configuration-driven (Metadata-Driven).
- **Temporal & Immutable**: Immutability via an Event Store. Full temporal versioning (`validFrom` and `validTo`) on all business objects. No hard deletions.
- **Strict Single-Ownership / Federated Boundaries**: Objects must belong to exactly one Owner Company. Multi-company users are supported, but data access is strictly isolated.
- **AI-Native Workflow**: AI is a core intake and analysis engine, fully integrated, with abstracted provider logic and configurable prompts.
- **Graph-Based Relationships**: Business objects are nodes in a Knowledge Graph, and relations are configurable edge types.
- **Intelligent Dispatch & SLAs**: Auto-routing and multi-level configurable escalation matrices.

---

## 2. Complete Architecture

We adopt **Clean Architecture** layered with **Domain-Driven Design (DDD)** principles and **CQRS (Command Query Responsibility Segregation)** where applicable.

```
       +--------------------------------------------------------+
       |                  Presentation Layer                    |
       |     (REST Controllers, DTOs, Auth Guards, WebSockets)  |
       +---------------------------+----------------------------+
                                   |
                                   v
       +--------------------------------------------------------+
       |                  Application Layer                     |
       |      (CQRS Commands/Queries, Use Cases, SLA Schedulers, |
       |       Intelligent Dispatch, AI Service Intake, Flows)  |
       +---------------------------+----------------------------+
                                   |
                                   v
       +--------------------------------------------------------+
       |                    Domain Layer                        |
       |  (Aggregates, Entities, Value Objects, Domain Events,  |
       |   Workflow Engine, Relationship Graph, Temporal Specs) |
       +---------------------------+----------------------------+
                                   |
                                   v
       +--------------------------------------------------------+
       |                  Infrastructure Layer                  |
       |   (Prisma ORM, PostgreSQL Adapters, Redis Cache,       |
       |    LLM Service Providers, AWS S3/Object Storage,        |
       |    Event Bus Emitters, Elasticsearch Adapters)         |
       +--------------------------------------------------------+
```

### Architectural Decisions & Rationale:
1. **TypeScript & Node.js (Monorepo)**: Chosen for rapid, type-safe development, huge ecosystem, native JSON/metadata manipulation, and seamless React integration.
2. **Database (PostgreSQL + Prisma)**: Perfect for relational structures combined with JSONB for rich, schema-less metadata. Prisma provides compile-time safety and SQLite compatibility for local testing, while remaining 100% PostgreSQL ready.
3. **AI Abstraction Layer**: Pluggable adapter pattern. Prompt templates are stored in database metadata, loaded dynamically, and sent to a unified LLM Service.
4. **Temporal State Management**: To support the "nothing is deleted" and temporal rule, the base business object implements bi-temporal fields (`validFrom`, `validTo`). Query builders default to `validTo IS NULL` (or `>= NOW()`) unless retrieving historical states.
5. **Event Sourcing (Audit Store)**: Critical business actions write directly to an immutable `EventLog` table. This serves as the single source of truth for timelines.

---

## 3. Folder Structure

We organize the codebase as an enterprise-grade monorepo containing `backend` and `frontend`.

```
eltizam-tech/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma         # Unified Postgres/SQLite DB Schema
│   │   └── seed.ts               # Configuration Seed Data
│   ├── src/
│   │   ├── domain/               # DDD Core (Business Entities, Rules)
│   │   │   ├── entities/         # BusinessObject, Company, User, WorkOrder
│   │   │   ├── value-objects/    # Location, SLA, TemporalDate
│   │   │   └── services/         # WorkflowEngine, GraphEngine, DispatchEngine
│   │   ├── application/          # Use Cases, Handlers, Services
│   │   │   ├── ai/               # AIIntakeService, ImageAnalysisService
│   │   │   ├── auth/             # AuthService, TokenGenerator
│   │   │   ├── dispatch/         # DispatchService
│   │   │   └── sla/              # SLAService, EscalationService
│   │   ├── infrastructure/       # DB, Cache, Messaging, LLM Adapters
│   │   │   ├── database/         # PrismaRepositories
│   │   │   ├── llm/              # OpenAIProvider, Anthropic, MockLLM
│   │   │   └── event-bus/        # LocalEventBus, RedisReadyEventBus
│   │   └── presentation/         # Express Controllers, Router, DTOs
│   │       ├── controllers/      # AuthController, ObjectController, AIController
│   │       └── middleware/       # AuthGuard, TenantContext, AuditLogger
│   ├── tests/                    # Integration & Unit Tests
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/           # Reusable UI Atoms, Molecules
│   │   ├── context/              # Auth, Org, Graph Context
│   │   ├── views/                # Full screens (Dashboard, AI Intake, Ops, Admin)
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   └── tailwind.config.js
├── README.md
└── package.json                  # Root Monorepo configuration
```

---

## 4. Database Schema (PostgreSQL Design)

Our database is designed around a unified Metadata-Driven, Graph-Based, Temporal, and Auditable model.

```sql
-- 1. Multi-Tenant / Federated Enterprise
CREATE TABLE companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  enterprise_group_id UUID NULL,
  erp_config JSONB NULL,          -- Configurable ERP integration endpoints
  financial_config JSONB NULL,    -- Financial system metadata & cost centers
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- 2. Configuration & Metadata Engines (Hierarchy & Terminology)
CREATE TABLE hierarchy_definitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_company_id UUID NOT NULL REFERENCES companies(id),
  level_name VARCHAR(100) NOT NULL, -- e.g. 'Property', 'Building', 'Zone', 'Unit'
  sort_order INT NOT NULL,
  metadata JSONB NULL,              -- Configurable validation rules
  UNIQUE(owner_company_id, level_name)
);

CREATE TABLE geography_definitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  level_name VARCHAR(100) NOT NULL, -- e.g. 'Country', 'Region', 'City', 'District'
  sort_order INT NOT NULL,
  UNIQUE(level_name)
);

-- 3. The Core Business Object (Temporal & Extensible)
CREATE TABLE business_objects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_company_id UUID NOT NULL REFERENCES companies(id),
  object_type VARCHAR(100) NOT NULL, -- e.g. 'Asset', 'PropertyNode', 'UserNode'
  status VARCHAR(100) NOT NULL,
  tags TEXT[] NULL,
  metadata JSONB NOT NULL DEFAULT '{}', -- Flexible custom attributes
  created_by UUID NULL,
  modified_by UUID NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  modified_at TIMESTAMP NOT NULL DEFAULT NOW(),
  -- Temporal System
  valid_from TIMESTAMP NOT NULL DEFAULT NOW(),
  valid_to TIMESTAMP NULL
);

-- Custom Fields Metadata Table
CREATE TABLE custom_field_definitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_company_id UUID NOT NULL REFERENCES companies(id),
  object_type VARCHAR(100) NOT NULL,
  field_name VARCHAR(100) NOT NULL,
  field_type VARCHAR(50) NOT NULL, -- 'STRING', 'NUMBER', 'BOOLEAN', 'JSON'
  is_required BOOLEAN DEFAULT FALSE,
  default_value TEXT NULL
);

-- 4. Dynamic Relationship Engine (The Knowledge Graph Edges)
CREATE TABLE relationship_types (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_company_id UUID NOT NULL REFERENCES companies(id),
  name VARCHAR(100) NOT NULL, -- e.g. 'Contains', 'Depends On', 'Serves'
  inverse_name VARCHAR(100) NULL,
  UNIQUE(owner_company_id, name)
);

CREATE TABLE relationships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  relationship_type_id UUID NOT NULL REFERENCES relationship_types(id),
  source_id UUID NOT NULL REFERENCES business_objects(id),
  target_id UUID NOT NULL REFERENCES business_objects(id),
  valid_from TIMESTAMP NOT NULL DEFAULT NOW(),
  valid_to TIMESTAMP NULL,
  metadata JSONB NULL -- Custom edge weight, routing costs, etc.
);

-- 5. Configurable Workflow Engine
CREATE TABLE workflow_definitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_company_id UUID NOT NULL REFERENCES companies(id),
  name VARCHAR(255) NOT NULL,
  object_type VARCHAR(100) NOT NULL,
  states JSONB NOT NULL,             -- Array of states & visual positions
  transitions JSONB NOT NULL,        -- Valid triggers, conditions, approvals
  sla_config JSONB NOT NULL,         -- Default SLAs for states (Response, Resolution)
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 6. Immutable Event Store (Audit & Chronological Logging)
CREATE TABLE event_store (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_object_id UUID NULL REFERENCES business_objects(id),
  actor_id UUID NULL,
  company_id UUID NOT NULL REFERENCES companies(id),
  action_type VARCHAR(100) NOT NULL, -- 'CREATE', 'UPDATE', 'APPROVE', 'DISPATCH', 'AI_ANALYSIS'
  payload JSONB NOT NULL,            -- State diff, AI confidence outputs, etc.
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- 7. Specific Domain Implementations extending Business Objects
CREATE TABLE users (
  id UUID PRIMARY KEY REFERENCES business_objects(id),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  roles VARCHAR(100)[] NOT NULL,     -- Array of global or company-level roles
  refresh_token VARCHAR(555) NULL
);

-- Dispatch Teams
CREATE TABLE dispatch_teams (
  id UUID PRIMARY KEY REFERENCES business_objects(id),
  team_name VARCHAR(255) NOT NULL,
  team_type VARCHAR(50) NOT NULL, -- 'RESIDENTIAL', 'FLYING'
  skills VARCHAR(100)[] NOT NULL,
  shift_hours VARCHAR(100) NOT NULL, -- e.g. '08:00-17:00'
  current_workload INT DEFAULT 0
);

-- Service Requests
CREATE TABLE service_requests (
  id UUID PRIMARY KEY REFERENCES business_objects(id),
  intake_channel VARCHAR(50) NOT NULL, -- 'WHATSAPP', 'EMAIL', 'WEB', 'MOBILE'
  description TEXT NOT NULL,
  raw_payload JSONB NULL,               -- Original intake message/email headers
  extracted_intent JSONB NOT NULL,      -- AI response payload
  priority VARCHAR(50) NOT NULL,
  reporter_info JSONB NOT NULL,
  ai_confidence FLOAT NOT NULL,
  status VARCHAR(100) NOT NULL
);

-- Work Orders
CREATE TABLE work_orders (
  id UUID PRIMARY KEY REFERENCES business_objects(id),
  service_request_id UUID NULL REFERENCES service_requests(id),
  assigned_team_id UUID NULL REFERENCES dispatch_teams(id),
  sla_due_at TIMESTAMP NOT NULL,
  escalation_level INT DEFAULT 0,
  is_repeat_failure BOOLEAN DEFAULT FALSE,
  root_cause_recommendation TEXT NULL,
  previous_wo_id UUID NULL REFERENCES work_orders(id)
);
```

---

## 5. Domain Model (DDD Structure)

The core operations of Eltizam-Tech use bounded contexts:
- **`BusinessObject` Aggregate**: Base aggregate root that encapsulates custom property/field validations, ownership integrity, and temporal queries.
- **`Workflow` Aggregate**: Holds the logic for evaluating state transitions, verifying if transition conditions (roles, field presence, dynamic approvals) are met, and firing transition actions.
- **`LLMAnalysis` Value Object**: Encapsulates results of LLM prompt completions, including sentiment, extracted entities, intent classifications, and confidence bounds.
- **`SLACompliance` Aggregate**: Evaluates timing markers, escalates work orders dynamically based on escalation chains when a deadline is breached, and emits notifications.

---

## 6. API Specifications (REST Engine)

All APIs are multi-tenant and prefixed with `/api/v1`. Headers must include a JWT `Authorization: Bearer <token>` and `X-Company-ID: <uuid>`.

### Auth Endpoints:
- `POST /api/v1/auth/login` -> Yields Access Token (JWT), Refresh Token, and context info.
- `POST /api/v1/auth/refresh` -> Exchanges valid refresh token for a new access token.
- `GET /api/v1/auth/me` -> Retrieves current user profile, active company, roles, and allowed hierarchy levels.

### Hierarchy & Business Object Endpoints:
- `POST /api/v1/objects` -> Create custom business object. Validates schema against custom fields.
- `GET /api/v1/objects/:id` -> Retrieve specific temporal version (supports optional `?asOf=TIMESTAMP`).
- `PUT /api/v1/objects/:id` -> Update object (under the hood, increments/creates a temporal version, logs to Event Store).
- `GET /api/v1/graph/nodes` -> Graph query showing business objects and relations.
- `POST /api/v1/graph/edges` -> Draw a relationship between business objects.

### AI Service Intake & Ops:
- `POST /api/v1/ai/intake` -> Receives raw channel payloads (e.g., Simulated WhatsApp or Web text). Invokes dynamic prompt and returns AI-extracted JSON.
- `POST /api/v1/ai/analyze-image` -> Performs simulated analysis on uploaded files. Detects specific leaks, fire alarms, electrical failures, and tags the parent business object.
- `POST /api/v1/work-orders/dispatch` -> Programmatically computes the best Dispatch Team for a given incident based on skills, workloads, location, shifts, and SLA.
- `POST /api/v1/work-orders/:id/transition` -> Transition Work Order with conditions check.

---

## 7. Workflow Diagrams

```
   [Service Intake]
          │
          ▼
   [Extract Intent (AI)] ──────(Confidence < 0.70?)─────► [Request Clarification]
          │                                                       │
          │ (Confidence >= 0.70)                                  │ (User Answers)
          ▼                                                       ▼
   [Create Service Request] ────────────────────────────► [Auto-Detect Repeat Failure]
          │
          ▼
   [Execute Intelligent Dispatch]
          │
          ├──► Match Skills (HVAC, Plumbing, etc.)
          ├──► Check Active Shift & Distance
          └──► Assign Team & SLA Start
          │
          ▼
   [Work Order Lifecycle]
     Draft ──► Assigned ──► Accepted ──► In Progress ────► Supervisor Review ──► Approved ──► Closed
                                            │                      │
                                            ▼                      ▼
                                      [Pause / Reject]      [Escalate / Reject]
```

---

## 8. Sequence Diagrams

```
[Customer]          [Intake Controller]      [AI Extractor]       [Dispatcher]         [DB / Event Store]
    │                        │                     │                    │                       │
    │─── Send Service Request ──►                  │                    │                       │
    │    (WhatsApp/Web)      │                     │                    │                       │
    │                        │─── Extract Info ───►│                    │                       │
    │                        │    (With dynamic    │                    │                       │
    │                        │     prompts)        │                    │                       │
    │                        │◄── Return JSON ─────│                    │                       │
    │                        │    (Category, Asset,│                    │                       │
    │                        │     Priority, Confidence)                │                       │
    │                        │                                          │                       │
    │                        │─── Query Best Team ─────────────────────►│                       │
    │                        │                                          │─── Query Availability ────►
    │                        │                                          │◄── Available Teams ────────
    │                        │─── Persist SR, Work Order, Event ───────────────────────────────►│
    │                        │                                                                  │─── Log Create Audit
    │◄── Intake Succeeded ───│                                                                  │◄── Confirm Saved
```

---

## 9. Security Model

Security is built on a non-negotiable **Federated Multi-Tenant Architecture**:
- **Tenant Isolation**: Every database query is restricted by the current tenant context. In Prisma middleware or custom repository wrappers, we append `owner_company_id = tenantId` to all queries.
- **RBAC (Role-Based Access Control)**: Access to operations (e.g. "Configure Workflows", "Approve Escalation") is restricted by specific user roles (`SuperAdmin`, `EnterpriseAdmin`, `ServiceManager`, `Technician`).
- **ABAC (Attribute-Based Access Control)**: Access to specific objects can be constrained by temporal validity (`validFrom <= now` and `validTo IS NULL or validTo >= now`) and spatial boundary (e.g. a manager can only view assets within their assigned region in the Geography Hierarchy).

---

## 10. UI Wireframes

We present an elegant, dark-themed responsive Next-Generation Operations Dashboard:

```
+-------------------------------------------------------------------------------------------------+
|  ELTIZAM-TECH   [Tenant: Dubai Properties]   [Role: Enterprise Admin]           User: Sarah     |
+-------------------------------------------------------------------------------------------------+
|  [DASHBOARD]     [KNOWLEDGE GRAPH]     [AI INTAKE CENTER]     [WORK ORDERS]     [ADMIN CONFIG]  |
+-------------------------------------------------------------------------------------------------+
|                                                                                                 |
|   +---------------------------------------+   +---------------------------------------------+   |
|   |  AI Channel Intake Simulator          |   |  Active Service Requests & Work Orders      |   |
|   |  Channel: [WhatsApp   V]              |   |  ID     | Status   | Team       | SLA Alert|   |
|   |  Input: [ "AC is leaking water in..." ] |   |  WO-092 | Progress | Team Delta | 22m remaining|   |
|   |  Image: [ Select mock_leak.jpg   V]   |   |  WO-083 | Review   | Team Beta  | Escalated L1 |   |
|   |                                       |   +---------------------------------------------+   |
|   |  [RUN AI ANALYSIS]                    |                                                     |
|   |                                       |   +---------------------------------------------+   |
|   |  Extracted: Category: HVAC (98%)      |   |  Platform Infrastructure Status             |   |
|   |             Property: Tower A, Unit 12|   |  Postgres: Online | LLM Adapter: OpenAI     |   |
|   |  [Create & Dispatch Work Order]       |   |  Graph Engine: Active | Event Bus: Ready    |   |
|   +---------------------------------------+   +---------------------------------------------+   |
|                                                                                                 |
|   +-----------------------------------------------------------------------------------------+   |
|   |  Immutable Platform Audit Log (Timeline)                                                |   |
|   |  [14:02:11] WO-092 Escalated to Supervisor (SLA Timer Expired)                          |   |
|   |  [13:58:32] AI Engine auto-detected Repeat Failure for Asset "Chiller-09" (Same room 12d)   |   |
|   |  [13:50:00] Web Request intake parsed: Sentiment=Angry, Category=Plumbing, Confidence=0.96 |   |
|   +-----------------------------------------------------------------------------------------+   |
+-------------------------------------------------------------------------------------------------+
```

---

## 11. Implementation Roadmap

- **Phase 1: Foundations** -> Setup monorepo, DB schemas, Core Entities, Graph Engine.
- **Phase 2: Use Cases** -> SLA Engine, Workflow Engine, AI Extractor & Prompt Configuration, Intake Channels.
- **Phase 3: Presentation & UI** -> Build high-fidelity Express APIs, frontend React dashboard, and Interactive Simulators.
- **Phase 4: Hardening & Testing** -> Full unit tests for engines, end-to-end flow checks, and edge-case validation.
