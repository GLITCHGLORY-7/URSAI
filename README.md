# URSAI — Urban Resource Swarm AI

**One City. Multiple Departments. Intelligent Coordination.**

URSAI is an AI-assisted, multi-agent urban emergency response and Digital Twin coordination platform built for **Chennai, Tamil Nadu, India** (`13.0827° N, 80.2707° E`). It demonstrates how 12 specialized city department agents collaborate through a central **Swarm Coordinator**, a deterministic + Gemini-assisted **Decision Engine**, road-snapped **OSRM** routing, and an interactive **Chennai Digital Twin** command center.

![URSAI Command Center](docs/images/ursai-command-center.png)

---

## Key Capabilities

- **Multi-Agent Swarm Coordination**: 12 specialized department agents (`EMS`, `Police`, `Fire & Rescue`, `Traffic`, `Hospital`, `Disaster Management`, `Public Works`, `Electricity`, `Water & Sewerage`, `Weather & Environment`, `Emergency Communications`, `City Administration`) activated dynamically based on incident requirements.
- **AI-Assisted Decision Engine with Deterministic Fallback**: Server-side Gemini API integration (`/api/ai/analyze`) validated with **Zod** schemas, with automatic deterministic rule-based fallback (`AI: DEGRADED`) when no API key is configured or external inference fails.
- **Road-Snapped Routing & Ambulance-to-Hospital Transfer**: Proxied **OSRM** street routing (`/api/routing`) with a 31-node **Chennai Arterial Road Graph** Dijkstra fallback so vehicles always follow real road corridors. Upon reaching an incident, EMS ambulances automatically search for the nearest ready hospital and transport patients for handover before incident resolution.
- **Visual Role Map Markers**: Custom transparent-background SVG icons for all 12 roles (ambulances, patrol cars, fire engines, utility trucks, hospitals, substations, water pumps, comms towers, and command center) with hover tooltips, click popups, and a collapsible visual legend.
- **Digital Twin, What-If Lab & Stress Testing**: Isolated scenario comparisons, seeded reproducible scenario generation (Mulberry32 PRNG), predictive pressure estimates, and a 10-cycle chaos & multi-incident stress suite.

---

## Website Interface & Options Guide

### 1. Top Command Bar Controls
| Control / Indicator | Purpose |
|---|---|
| **Intro** | Replays the 4-stage interactive URSAI briefing animation explaining the problem, AI validation, Swarm Coordinator, and Digital Twin execution. |
| **Simulate Accident** | Generates a randomized road accident at one of 20 Chennai locations, randomizes hospital/traffic conditions, and dispatches EMS, Police, Traffic, Hospital, and conditional Fire & Rescue. |
| **Fire** | Simulates a building fire in Chennai, activating Fire & Rescue, EMS, Police, Hospital, Traffic, and conditional Electricity grid isolation. |
| **Flood** | Simulates an urban flood, activating Disaster Management, Water & Sewerage, Public Works, Weather & Environment, Traffic, and Police. |
| **Multi-Incident** | Spawns 4 simultaneous randomized incidents across Chennai (`Road Accident`, `Building Fire`, `Urban Flood`, `Electrical Incident`) to demonstrate resource contention and priority queueing. |
| **Pause / Resume** | Pauses or resumes the live simulation tick loop and vehicle movement. |
| **Reset** | Clears all active incidents, releases all 23 resources, resets all 12 agents to `AVAILABLE`, and clears route caches. |
| **AI / Routing / Clock Pills** | Displays live Gemini AI status (`READY` / `DEGRADED`), routing mode (`OSRM` / `FALLBACK`), and simulation tick counter (`T+n`). |

### 2. Interactive Chennai Map Controls & Legend
- **Map Layers (Top-Right Floating Card)**:
  - **Traffic Zones**: Toggles translucent congestion circles (`Red` = Heavy/Blocked, `Amber` = Moderate, `Blue` = Normal, `Green` = Active Simulated Green Corridor).
  - **Hospitals**: Toggles the 10 simulated Chennai hospital markers (`H` building icons) showing bed/ICU readiness on hover/click.
  - **Facilities & Command**: Toggles power substations, stormwater pumps, telecom relays, and the GCC Command Center.
  - **Active Routes & Units**: Toggles live road polylines and moving SVG vehicle markers.
  - **Standby Fleet**: Reveals idle/parked ambulances, police, fire, and utility units at their base stations.
  - **Recenter Button**: Resets the map view to central Chennai (`13.0827, 80.2707`).
- **Visual Legend (Bottom-Left Collapsible Card)**: Displays all 12 department SVG icons alongside short labels; click the header to collapse or expand.

### 3. Sidebar Navigation (12 Operational Views)
1. **Command Center**: Unified 3-column operational view with 6 KPI cards, active incident selector, Explainable Decision Summary, interactive Chennai map, department activity grid, hospital readiness, and live Swarm Event Timeline.
2. **Incidents**: Searchable and sortable (`Newest` / `Highest Priority`) incident cards with expandable department task lists and manual **Mark Resolved** controls.
3. **Department Agents**: Card grid for all 12 department agents showing icon, live status badge, assigned incident, resource availability, mission progress bar/ETA, and activation triggers.
4. **Resource Management**: Filterable table (`All` / `Available` / `Assigned`) of all 23 simulated fleet and command units, plus a live Resource Conflict log.
5. **Digital Twin**: Controls for simulated city weather (`CLEAR`, `OVERCAST`, `HEAVY_RAIN`, `CYCLONE_ALERT`), live hospital bed/ICU pools, traffic zones, and utility infrastructure load.
6. **Scenario Simulator**: Manual configurator (incident type, 20 Chennai locations, severity, affected people) plus a deterministic **Seeded Generator** for reproducible scenario replays.
7. **Predictions**: Rule-based and simulated-load pressure forecasts for Emergency Resource Demand, Hospital Capacity, Traffic Corridors, and Infrastructure/Weather risk.
8. **Analytics**: Live KPI cards and SVG data visualizations (**Bar Chart** for department activation frequency, **Donut Chart** for incident severity distribution, **Line Chart** for historical simulated response times) with severity filtering.
9. **What-If Laboratory**: Runs isolated Baseline vs. Alternative comparisons without mutating active map missions (e.g., *Primary Hospitals Unavailable*, *Ambulance Fleet Shortage*, *Heavy Congestion*, *Simultaneous AI + OSRM Failure*).
10. **Stress Testing**: Executes a 10-cycle chaos & multi-incident repeatability suite (50 total incidents) verifying zero duplicate resource allocations and deterministic fallback resilience.
11. **Event History**: Searchable and type-filterable log of all deduplicated Event Bus messages (`INCIDENT_DETECTED`, `DECISION_CREATED`, `RESOURCE_ASSIGNED`, `ROUTE_UPDATED`, `TASK_COMPLETED`, `INCIDENT_RESOLVED`, etc.).
12. **Settings**: Simulation speed multiplier (`1x`, `2x`, `5x`), chaos fault-injection toggles (*Force AI Failure*, *Force OSRM Failure*, *Disable Hospitals*), evaluation history reset, and simulation boundary disclosures.

---

## System Architecture

```text
LAYER 1 — PRESENTATION     Next.js App Router UI · 12 Operational Views · Chennai Leaflet Map
LAYER 2 — INTELLIGENCE     /api/ai/analyze (Gemini) · Zod Validation · Deterministic Decision Engine
LAYER 3 — ORCHESTRATION    Swarm Coordinator · Department Registry · Resource Allocator · Event Bus
LAYER 4 — AGENT ECOSYSTEM  12 Department Agents (Lifecycle: Activation → Dispatch → Execution → Release)
LAYER 5 — CITY SIMULATION  Digital Twin State · OSRM Proxy (/api/routing) · Road-Graph Fallback · Hospitals
LAYER 6 — DATA & EVAL      In-Memory + localStorage Persistence · Prediction · Learning · What-If · Stress
```

---

## Project Structure

```text
src/
├── agents/                 # 12 department agent factories and state transitions
├── app/
│   ├── api/ai/analyze/     # Server-side Gemini API route with Zod validation & fallback
│   ├── api/routing/        # Server-side OSRM routing proxy with retry & caching
│   ├── globals.css         # Light-mode design tokens
│   ├── layout.tsx          # Plus Jakarta Sans & Inter typography
│   └── page.tsx            # Entry point
├── components/
│   ├── command-center/     # Main shell + 4-stage UrsaiIntroOverlay
│   ├── map/                # ChennaiMap (Leaflet) + 12 SVG role icons (mapIcons.ts)
│   └── views/              # Secondary operational views & SVG analytics charts
├── coordination/           # SwarmCoordinator & simulation tick lifecycle
├── data/                   # Chennai locations, 10 hospitals, 23 resources, traffic & grid
├── decision-engine/        # Deterministic Decision Engine + Zod schemas
├── departments/            # Central 12-department registry
├── events/                 # Idempotent EventBus
├── hooks/                  # useUrsaiSimulation React hook
├── hospitals/              # Hospital scoring, notification & release
├── learning/               # Post-mission evaluation & bottleneck summarization
├── prediction/             # Deterministic & simulated-load pressure forecasting
├── resources/              # Nearest-unit allocation & priority conflict resolution
├── routing/                # OSRM client, Chennai arterial road graph & arc-length interpolation
├── simulation/             # Seeded Scenario Generator, What-If Lab & Stress Tester
└── types/                  # TypeScript domain models
tests/
└── ursai.test.ts           # Automated test suite (node:test via tsx)
```

---

## Getting Started

### Prerequisites
- **Node.js** `20+` (tested on `v24.17.0`)
- **npm** `10+`

### Installation & Local Run
```bash
npm install
cp .env.example .env.local   # Optional: add GEMINI_API_KEY for live AI recommendations
npm run dev
```
Open **http://localhost:3000** in your browser.

### Environment Variables (Optional)
See [`.env.example`](.env.example):
```env
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
```
> **Note**: `GEMINI_API_KEY` is read strictly server-side in `src/app/api/ai/analyze/route.ts` and never exposed to browser code. When unset, URSAI operates seamlessly using its deterministic Decision Engine fallback.

---

## Verification & Testing

```bash
npm test            # Runs 7 automated test groups covering 10 core scenarios
npx tsc --noEmit    # TypeScript strict type checking
npm run lint        # ESLint verification
npm run build       # Next.js production build
```

---

## Operational Boundaries

URSAI is a **multi-agent Digital Twin simulation platform**. It does **not** dispatch real ambulances, control real traffic signals, reserve real hospital beds, or control power/water infrastructure. All hospital capacities, fleet movements, and incident detections in this build are simulated for coordination modeling and evaluation.
