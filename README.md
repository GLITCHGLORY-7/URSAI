# URSAI — Urban Resource Swarm AI

**One City. Multiple Departments. Intelligent Coordination.**

URSAI (**Urban Resource Swarm AI**) is an AI-assisted, multi-agent urban emergency response and Digital Twin coordination platform built for **Chennai, Tamil Nadu, India** (`13.0827° N, 80.2707° E`). It models how 12 independent city department agents collaborate through a central **Swarm Coordinator**, a schema-validated **Decision Engine**, road-snapped **OSRM** routing, and an interactive **Chennai Digital Twin** command center.

![URSAI Command Center](docs/images/ursai-command-center.png)

---

## Table of Contents

1. [What Problem Does URSAI Solve?](#1-what-problem-does-ursai-solve)
2. [How One Simulation Works (End-to-End Lifecycle)](#2-how-one-simulation-works-end-to-end-lifecycle)
3. [Complete Website Interface & Options Guide](#3-complete-website-interface--options-guide)
4. [The 12 Department Agents & Activation Matrix](#4-the-12-department-agents--activation-matrix)
5. [System Architecture & API Routes](#5-system-architecture--api-routes)
6. [Project Structure](#6-project-structure)
7. [Getting Started & Configuration](#7-getting-started--configuration)
8. [Automated Testing & Verification](#8-automated-testing--verification)
9. [Operational Boundaries & Roadmap](#9-operational-boundaries--roadmap)

---

## 1. What Problem Does URSAI Solve?

When a major road accident, high-rise building fire, or urban flood occurs in a dense city like Chennai, multiple agencies must respond together:

- **EMS / Ambulances** must reach casualties, triage, and transport patients to a hospital with available trauma/ICU capacity.
- **Police** must secure the perimeter and manage crowds.
- **Fire & Rescue** must handle extrication, suppression, or hazmat containment.
- **Traffic Management** must clear congestion and establish priority corridors.
- **Hospitals** must be notified early so emergency bays are ready before the ambulance arrives.
- **Utilities & Public Works** (Electricity, Water & Sewerage, Roads, Weather, Disaster Management) must isolate hazards, pump floodwater, or clear debris.

Traditionally, these departments operate in disconnected silos. **URSAI solves this fragmentation** with a single coordinated loop:

```text
One Incident → Intelligence & Validation → Swarm Coordinator → Selective Department Agents → Unified Response
```

Instead of activating every agency for every minor event, URSAI evaluates the incident, selects only the required departments, resolves fleet conflicts by priority, and tracks every action over an idempotent **Event Bus**.

---

## 2. How One Simulation Works (End-to-End Lifecycle)

When you trigger an incident (e.g., clicking **Simulate Accident** or **Multi-Incident**):

1. **City Condition Randomization**: Hospital bed/ICU availability and traffic zone congestion are randomized across Chennai so every simulation run tests realistic capacity constraints.
2. **Incident Detection**: A simulated incident is created at one of 20 Chennai locations with coordinates, severity (`LOW` / `MEDIUM` / `HIGH` / `CRITICAL`), and affected people count.
3. **AI-Assisted Decision & Validation**:
   - The server-side `/api/ai/analyze` route queries **Gemini** (if `GEMINI_API_KEY` is configured) and validates the JSON response with **Zod** (`GeminiRecommendationSchema`).
   - If the key is unset or inference fails, URSAI activates its **deterministic rule-based Decision Engine** (`AI: DEGRADED`) and records an `AI_DEGRADED` event—never blocking dispatch.
4. **Swarm Coordination & Resource Allocation**:
   - The **Swarm Coordinator** activates only the required departments and assigns the nearest available simulated units from the 23-unit registry.
   - If all units for a department are busy on another active mission, URSAI logs a `RESOURCE_CONFLICT` and either preempts a lower-priority mission or queues the request—guaranteeing no unit is ever double-booked.
5. **Road-Snapped Routing (`/api/routing`)**:
   - Mobile vehicles request exact street geometry from **OSRM** via the server-side `/api/routing` proxy (with caching and retry).
   - If OSRM is unreachable or chaos mode is enabled, URSAI falls back to a **31-node Chennai Arterial Road Graph** (Dijkstra shortest path) so vehicles still follow real road corridors.
6. **Scene Arrival → Nearby Hospital Search → Handover**:
   - Dispatched vehicles move smoothly along road segments using geodesic arc-length interpolation.
   - When an **EMS ambulance** reaches the incident scene (`AGENT_ARRIVED`), it searches for the nearest suitable hospital (`selectOptimalHospital`) from the incident coordinates, updates the hospital to `RECEIVING`, and routes from the incident to the hospital (`TO_HOSPITAL`).
   - Upon reaching the hospital (`TASK_COMPLETED`), patient handover is recorded, the incident resolves (`INCIDENT_RESOLVED`), and all units are released back to `AVAILABLE`.

---

## 3. Complete Website Interface & Options Guide

### A. 4-Stage Interactive Intro Briefing
On first visit, URSAI presents a 4-stage animated briefing explaining:
1. **`01 · THE URBAN CHALLENGE`** — Fragmented city departments vs. unified coordination.
2. **`02 · INTELLIGENCE & VALIDATION`** — Gemini AI + Zod schema + deterministic safety fallback.
3. **`03 · SWARM COORDINATOR`** — Selective department activation and priority conflict handling.
4. **`04 · DIGITAL TWIN EXECUTION`** — Road-snapped routing, Green Corridors, and hospital handover.

You can step through manually (**Next Step** / progress dots), press **Escape** or **Skip Intro**, click **Launch Command Center**, or replay it anytime using the **Intro** button in the top bar.

### B. Top Command Bar Controls
| Option / Control | What It Does |
|---|---|
| **Intro** | Reopens the 4-stage URSAI briefing overlay. |
| **Simulate Accident** | Launches a randomized road accident in Chennai; dispatches EMS, Police, Traffic, Hospital, and conditional Fire & Rescue. |
| **Fire** | Launches a randomized building fire; dispatches Fire & Rescue, EMS, Police, Hospital, Traffic, and conditional Electricity isolation. |
| **Flood** | Launches a randomized urban flood; dispatches Disaster Management, Water & Sewerage, Public Works, Weather & Environment, Traffic, and Police. |
| **Multi-Incident** | Spawns **4 simultaneous randomized incidents** (`Road Accident`, `Building Fire`, `Urban Flood`, `Electrical Incident`) across Chennai to demonstrate multi-agent contention and priority queueing. |
| **Pause / Resume** | Pauses or resumes the live simulation tick loop and vehicle movement. |
| **Reset** | Clears all active incidents, releases all 23 resources, resets all 12 agents to `AVAILABLE`, and clears route caches. |
| **Status Pills** | Live indicators for **AI** (`READY` / `DEGRADED`), **Routing** (`OSRM` / `FALLBACK`), and **Simulation Clock** (`T+n`). |

### C. Interactive Chennai Map, Circles & Visual Legend
- **Translucent Map Circles (Traffic Zones)**:
  - **Red Circle**: `HEAVY` or `BLOCKED` traffic congestion zone.
  - **Amber Circle**: `MODERATE` traffic congestion zone.
  - **Blue Circle**: `NORMAL` traffic flow.
  - **Green Circle**: **Simulated Green Corridor Active** — prioritized emergency transit zone activated by Traffic Management.
- **Visual SVG Role Markers** (zero text abbreviations):
  - Mobile vehicles (Ambulance, Police Patrol Car, Fire Engine, Public Works Truck, Electricity Vehicle, Water Tanker) move live along road polylines.
  - Fixed facilities (10 Hospitals, Power Substations, Stormwater Pumps, Comms Towers, GCC Command Center) use distinct facility SVG icons.
  - Hovering or clicking any marker opens a detailed tooltip/popup with **Department**, **Resource/Facility**, **Agent Status**, **Assigned Incident**, **Current Task**, **Availability**, and **ETA**.
- **Map Layers Panel (Top-Right)**: Toggle visibility of `Traffic Zones`, `Hospitals`, `Facilities & Command`, `Active Routes & Units`, `Standby Fleet`, or click the **Compass** icon to recenter on Chennai.
- **Visual Legend (Bottom-Left)**: Collapsible card showing all 12 department SVG icons alongside short labels.

### D. Sidebar Navigation (All 12 Operational Views)
1. **Command Center**: Unified dashboard with 6 KPI cards (`Active Incidents`, `System Status`, `Active Agents`, `Available Resources`, `Avg Response`, `Severity Mix`), Incident Selector, Explainable Decision Summary, Chennai Map, Department Activity, Hospital Readiness, and Live Swarm Event Timeline.
2. **Incidents**: Searchable and sortable (`Newest` / `Highest Priority`) incident cards with expandable department task breakdowns and manual **Mark Resolved & Release Units** buttons.
3. **Department Agents**: Filterable grid of all 12 Swarm Agents showing department icon, live status badge, assigned incident, free resource ratio, mission progress bar/ETA, and activation triggers.
4. **Resource Management**: Filterable table (`All` / `Available` / `Assigned`) of all 23 simulated fleet and command units, plus a **Resource Conflicts Detected** panel when contention occurs.
5. **Digital Twin**: Live weather selector (`CLEAR`, `OVERCAST`, `HEAVY_RAIN`, `CYCLONE_ALERT`), simulated hospital bed/ICU pools, traffic zone multipliers, and utility node loads.
6. **Scenario Simulator**: Manual configurator (8 incident types, 20 Chennai locations, severity, affected people) and a deterministic **Seeded Generator** (Mulberry32 PRNG) for reproducible replays.
7. **Predictions**: Rule-based and simulated-load pressure forecasts (0–100 score + confidence + inputs) for Emergency Resource Demand, Hospital Capacity, Traffic Corridors, and Infrastructure/Weather Risk.
8. **Analytics**: Live KPI cards and custom SVG visualizations—**Bar Chart** (department activation frequency), **Donut Chart** (incident severity distribution), and **Line Chart** (historical simulated response times)—with severity filtering.
9. **What-If Laboratory**: Runs isolated Baseline vs. Alternative comparisons without affecting the live map (`Primary Hospitals Unavailable`, `Ambulance Fleet Shortage`, `Heavy Traffic Congestion`, `Simultaneous Critical Fire`, `AI + OSRM Failure`, `Cyclone Alert`).
10. **Stress Testing**: Runs a **10-cycle Chaos & Multi-Incident Stress Suite** (50 total incidents) verifying zero duplicate resource allocations and deterministic fallback resilience.
11. **Event History**: Searchable, type-filterable log of all deduplicated Event Bus messages.
12. **Settings**: Simulation speed multiplier (`1x`, `2x`, `5x`), chaos fault-injection toggles (*Force Gemini AI Failure*, *Force OSRM Failure*, *Mark All Hospitals Unavailable*), persisted history reset, and simulation boundary notices.

---

## 4. The 12 Department Agents & Activation Matrix

| # | Department Agent | Simulated Units | Primary Activation Triggers |
|---|---|---|---|
| 1 | **EMS / Ambulance** | 5 Ambulances (`AMB-101`..`105`) | Road accidents, building fires, floods with casualties, hazmat, disasters |
| 2 | **Police** | 2 Patrol Units (`POL-201`..`202`) | Road accidents, fires, floods, blockages, electrical, disasters |
| 3 | **Fire & Rescue** | 3 Fire Tenders (`FIR-301`..`303`) | Building fires, hazmat, electrical incidents, HIGH/CRITICAL road accidents |
| 4 | **Traffic Management** | 2 Rapid Units (`TRF-401`..`402`) | Road accidents, blockages, fires, floods, heavy congestion |
| 5 | **Hospital & Medical** | 10 Chennai Hospitals | Any incident with potential medical casualties |
| 6 | **Disaster Management** | 1 SDRF Command (`DIS-501`) | Urban floods, hazmat, major disasters, or 3+ simultaneous incidents |
| 7 | **Public Works / Roads** | 2 Road Crews (`PWD-601`..`602`) | Road blockages, urban floods, severe accidents, water failures |
| 8 | **Electricity / Power** | 2 Grid Teams (`ELC-701`..`702`) | Electrical incidents, HIGH/CRITICAL building fires, floods |
| 9 | **Water & Sewerage** | 2 Dewatering Units (`WTR-801`..`802`) | Urban floods, water infrastructure failures |
| 10 | **Weather & Environment** | 1 Telemetry Node (`WTH-901`) | Urban floods, hazmat, `HEAVY_RAIN` / `CYCLONE_ALERT` |
| 11 | **Emergency Comms** | 1 Comms Relay (`COM-1001`) | Activated for all multi-department responses |
| 12 | **City Administration** | 1 Command Desk (`ADM-1101`) | `CRITICAL` incidents, major disasters, or 3+ simultaneous incidents |

---

## 5. System Architecture & API Routes

```text
LAYER 1 — PRESENTATION     Next.js App Router · 12 Operational Views · Leaflet Light Map + SVG Markers
LAYER 2 — INTELLIGENCE     /api/ai/analyze (Gemini) · Zod Validation · Deterministic Decision Engine
LAYER 3 — ORCHESTRATION    Swarm Coordinator · Department Registry · Resource Allocator · Event Bus
LAYER 4 — AGENT ECOSYSTEM  12 Department Agents (Activation → Dispatch → Execution → Handover → Release)
LAYER 5 — CITY SIMULATION  Digital Twin State · /api/routing (OSRM Proxy) · Road-Graph Fallback · Hospitals
LAYER 6 — DATA & EVAL      In-Memory + localStorage · Prediction · Learning · What-If Lab · Stress Tester
```

### Server-Side API Routes
- **`POST /api/ai/analyze`** ([`src/app/api/ai/analyze/route.ts`](src/app/api/ai/analyze/route.ts)): Accepts incident telemetry, calls Gemini `generateContent` using server-only `GEMINI_API_KEY`, validates output with `GeminiRecommendationSchema`, and returns `fallback: true` (`AI: DEGRADED`) on missing key, timeout, or schema mismatch.
- **`GET /api/routing`** ([`src/app/api/routing/route.ts`](src/app/api/routing/route.ts)): Proxies OSRM driving directions (`overview=full&geometries=geojson`) with retry, `User-Agent`, and server-side caching to prevent browser CORS or rate-limit drops during multi-unit dispatches.

---

## 6. Project Structure

```text
src/
├── agents/                 # 12 department agent factories & state transitions
├── app/
│   ├── api/ai/analyze/     # Server-side Gemini AI route
│   ├── api/routing/        # Server-side OSRM routing proxy
│   ├── globals.css         # Light-mode design tokens (#F7F9FC, #FFFFFF, #2563EB)
│   ├── layout.tsx          # Plus Jakarta Sans & Inter fonts
│   └── page.tsx            # Application entry point
├── components/
│   ├── command-center/     # UrsaiCommandCenter + 4-stage UrsaiIntroOverlay
│   ├── map/                # ChennaiMap (Leaflet) + 12 SVG role icons (mapIcons.ts)
│   └── views/              # SecondaryViews (all operational panels & SVG charts)
├── coordination/           # SwarmCoordinator & simulation tick/handover lifecycle
├── data/                   # 20 Chennai locations, 10 hospitals, 23 resources, traffic & grid
├── decision-engine/        # Deterministic Decision Engine + Zod schemas
├── departments/            # Central 12-department registry
├── events/                 # Idempotent EventBus
├── hooks/                  # useUrsaiSimulation React hook
├── hospitals/              # Hospital scoring, notification & release
├── learning/               # Post-mission evaluation & bottleneck summarization
├── prediction/             # Deterministic & simulated-load pressure forecasting
├── resources/              # Nearest-unit allocation & priority conflict resolution
├── routing/                # OSRM client, 31-node Chennai road graph & arc-length interpolation
├── simulation/             # Seeded Scenario Generator, What-If Lab & Stress Tester
└── types/                  # TypeScript domain models
tests/
└── ursai.test.ts           # Automated test suite (node:test via tsx)
```

---

## 7. Getting Started & Configuration

### Prerequisites
- **Node.js** `20+` (verified on `v24.17.0`)
- **npm** `10+`

### Installation & Run
```bash
npm install
cp .env.example .env.local   # Optional: set GEMINI_API_KEY for live Gemini AI analysis
npm run dev
```
Open **http://localhost:3000** in your browser.

### Environment Variables
See [`.env.example`](.env.example):
```env
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
```
> **Security**: `GEMINI_API_KEY` is never exposed to browser code. When unset, URSAI runs cleanly using its deterministic Decision Engine fallback.

---

## 8. Automated Testing & Verification

Run the full verification suite:
```bash
npm test            # 7 automated test groups covering 10 core scenarios
npx tsc --noEmit    # TypeScript strict type checking
npm run lint        # ESLint verification
npm run build       # Next.js production build
```

Test coverage in [`tests/ursai.test.ts`](tests/ursai.test.ts) verifies:
1. **Road Accident** activation, `TO_HOSPITAL` ambulance transfer, and clean resolution.
2. **Building Fire** activation (including Fire & Rescue and Electricity).
3. **Urban Flood** activation (Disaster Management, Water, Public Works, Weather, Traffic).
4. **Multi-Incident & Resource Conflicts** with zero duplicate resource assignments.
5. **AI & OSRM Failure Fallbacks** (`DEGRADED` status with uninterrupted simulation).
6. **Full State Reset** (all incidents cleared, 23 resources released, 12 agents `AVAILABLE`).
7. **10-Cycle Repeatability Stress Suite**, **12-Department Registry**, **Seeded Scenario Generator**, and **What-If Comparison**.

---

## 9. Operational Boundaries & Roadmap

- **Simulation Only**: URSAI does **not** dispatch real ambulances, control real traffic signals, reserve real hospital beds, or operate power/water utilities.
- **Planned Real-World Integrations**: Authorized CCTV computer-vision incident feeds, live 108 EMS AVL telemetry, real hospital bed APIs, and authenticated operator RBAC.
