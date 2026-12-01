<p align="center">
  <img src="public/ursai-logo.jpg" alt="URSAI — Urban Resource Swarm AI Logo" width="220" />
</p>

# URSAI — Urban Resource Swarm AI

**One City. Multiple Departments. Intelligent Coordination.**

URSAI (**Urban Resource Swarm AI**) is an AI-assisted, multi-agent urban emergency response and Digital Twin coordination platform built for **Chennai, Tamil Nadu, India** (`13.0827° N, 80.2707° E`). It models how 12 independent city department agents collaborate through a central **Swarm Coordinator**, a schema-validated **Decision Engine**, road-snapped **OSRM** routing, and an interactive **Chennai Digital Twin** command center.

![URSAI Command Center](docs/images/ursai-command-center.png)

---

## What is URSAI & What Does It Do?

In a real city, when a major emergency happens—such as a road accident, a building fire, or an urban flood—**Ambulances, Police, Fire, Traffic, Hospitals, Electricity, and Water** usually operate in separate, disconnected systems. Because they don't share live information, ambulances get stuck in traffic, hospitals aren't warned in time, and resources are wasted.

**URSAI brings all 12 city departments together into one intelligent coordination brain** called the **Swarm Coordinator**:

1. **Detects & Analyzes the Emergency**: Evaluates incident type, severity, location, weather, traffic congestion, and hospital bed capacity using **Gemini AI + Zod validation** (with an automatic deterministic fallback if AI is offline).
2. **Activates Only the Right Departments**: Instead of sending everyone blindly, URSAI selects only the needed departments (e.g., *Road Accident* → EMS, Police, Traffic, Hospital, and conditional Fire & Rescue).
3. **Allocates Units & Resolves Conflicts**: Picks the nearest available simulated vehicle/crew and resolves multi-incident contention by priority without ever double-booking a unit.
4. **Drives Along Real Chennai Roads & Transfers Patients**: Routes units along **actual Chennai street geometry** (via OSRM + a 31-node Chennai road-network fallback), activates simulated **Green Corridors**, and once an ambulance reaches the incident spot, searches for the **nearest ready hospital** and drives there to complete patient handover.
5. **Tests "What-If" Scenarios & Resilience**: Lets operators simulate hospital outages, ambulance shortages, heavy rain, or AI/routing failures and inspect live analytics.

---

## Table of Contents

1. [What We Are Building & Why](#1-what-we-are-building--why)
2. [End-to-End Flow Diagram](#2-end-to-end-flow-diagram)
3. [System Architecture Diagram](#3-system-architecture-diagram)
4. [Visual Tour: Every Option & View Explained](#4-visual-tour-every-option--view-explained)
5. [The 12 Department Agents & Activation Matrix](#5-the-12-department-agents--activation-matrix)
6. [Deploying to Vercel](#6-deploying-to-vercel)
7. [Local Development & Configuration](#7-local-development--configuration)
8. [Automated Testing & Verification](#8-automated-testing--verification)
9. [Operational Boundaries & Roadmap](#9-operational-boundaries--roadmap)

---

## 1. What We Are Building & Why

### The Problem
When a major road accident, building fire, or urban flood strikes a dense city like Chennai, multiple departments must act simultaneously:
- **EMS / Ambulances** must reach casualties, triage, and transport patients to a hospital with available trauma or ICU beds.
- **Police** must secure the perimeter and manage crowds.
- **Fire & Rescue** must handle extrication, suppression, or hazmat containment.
- **Traffic Management** must clear congestion and establish priority corridors.
- **Hospitals** must prepare emergency bays before patients arrive.
- **Utilities & Public Works** (Electricity, Water & Sewerage, Roads, Weather, Disaster Management) must isolate electrical hazards, pump floodwater, or clear debris.

Traditionally, these agencies operate in **isolated silos** with separate dispatch tools and zero shared operational state—losing critical minutes and overloading nearby hospitals.

### Why URSAI?
URSAI demonstrates a **centralized, event-driven Multi-Agent Digital Twin** where:
```text
One Incident → Intelligence & Validation → Swarm Coordinator → Selective Department Agents → Unified Response
```
Instead of activating every agency blindly, URSAI evaluates incident severity, weather, traffic, and hospital readiness; activates **only the required departments**; resolves fleet conflicts by priority; routes units along **real Chennai roads**; and automatically transfers patients from the incident spot to the nearest ready hospital.

---

## 2. End-to-End Flow Diagram

```mermaid
flowchart TD
    A["Operator / Scenario Simulator<br/>(Simulate Accident, Fire, Flood, Multi-Incident)"] --> B["Incident Detection & City Randomization<br/>(20 Chennai Locations, 10 Hospitals, Traffic Zones)"]
    B --> C{"Intelligence Layer<br/>POST /api/ai/analyze"}
    C -->|"GEMINI_API_KEY Present"| D["Gemini AI Inference<br/>+ Zod Schema Validation"]
    C -->|"Key Missing / Timeout / Chaos"| E["Deterministic Decision Engine<br/>(AI: DEGRADED Fallback)"]
    D --> F["Validated Decision Plan<br/>(Required & Optional Departments, Priority)"]
    E --> F
    F --> G["Central Swarm Coordinator<br/>+ Idempotent Event Bus"]
    G --> H["Resource Manager<br/>(Nearest Unit + Priority Conflict Resolution)"]
    H --> I{"Routing Engine<br/>GET /api/routing"}
    I -->|"OSRM Online"| J["OSRM Street Geometry<br/>(Exact Chennai Roads)"]
    I -->|"OSRM Offline / Fallback"| K["31-Node Chennai Road Graph<br/>(Dijkstra Shortest Path)"]
    J --> L["Live Vehicle Simulation<br/>(Arc-Length Interpolation)"]
    K --> L
    L -->|"EMS Arrives at Scene"| M["Search Nearest Ready Hospital<br/>(selectOptimalHospital)"]
    M --> N["EMS Routes to Hospital<br/>(TO_HOSPITAL + Green Corridor)"]
    N --> O["Patient Handover (TASK_COMPLETED)<br/>→ Incident Resolved & Units Released"]
```

---

## 3. System Architecture Diagram

```mermaid
flowchart LR
    subgraph L1["LAYER 1 — PRESENTATION (Next.js App Router + Tailwind)"]
        UI["12 Operational Views + 4-Stage Intro Overlay"]
        MAP["Chennai Light Map (Leaflet + 12 SVG Role Icons)"]
    end

    subgraph L2["LAYER 2 — INTELLIGENCE"]
        AI["/api/ai/analyze (Gemini)"]
        ZOD["Zod Schema & Safety Validation"]
        DEC["Deterministic Decision Engine"]
    end

    subgraph L3["LAYER 3 — ORCHESTRATION"]
        COORD["Swarm Coordinator"]
        BUS["Idempotent Event Bus"]
        ALLOC["Resource Allocator & Conflict Engine"]
    end

    subgraph L4["LAYER 4 — 12 DEPARTMENT AGENTS"]
        AGTS["EMS · Police · Fire · Traffic · Hospital · Disaster<br/>Public Works · Electricity · Water · Weather · Comms · Admin"]
    end

    subgraph L5["LAYER 5 — CITY SIMULATION & ROUTING"]
        TWIN["Digital Twin State (Chennai)"]
        RTE["/api/routing (OSRM Proxy) + Chennai Road Graph"]
        HOSP["Hospital Readiness Engine"]
    end

    subgraph L6["LAYER 6 — EVALUATION & RESILIENCE"]
        EVAL["Prediction · Learning · What-If Lab · 10-Cycle Stress Suite"]
    end

    L1 <--> L3
    L2 --> L3
    L3 <--> L4
    L3 <--> L5
    L5 --> L6
```

---

## 4. Visual Tour: Every Option & View Explained

### 4.1 4-Stage Interactive Intro Briefing (`Intro` Button)
![URSAI Intro Overlay](docs/images/intro-overlay.png)
- **What it does**: Plays automatically on first visit (and can be replayed anytime via **Intro** in the top bar) to explain URSAI across 4 animated stages:
  1. `01 · THE URBAN CHALLENGE` — Fragmented silos vs. unified coordination.
  2. `02 · INTELLIGENCE & VALIDATION` — Gemini inference + Zod validation + deterministic fallback.
  3. `03 · SWARM COORDINATOR` — Selective activation of only required departments.
  4. `04 · DIGITAL TWIN EXECUTION` — Road-snapped routing, Green Corridors, and hospital handover.

---

### 4.2 Command Center & Top Bar Controls (`Command Center`)
![URSAI Command Center](docs/images/ursai-command-center.png)
- **Top Command Bar**:
  - **Intro**: Reopens the 4-stage URSAI briefing.
  - **Simulate Accident / Fire / Flood**: Randomizes Chennai hospital bed capacity & traffic congestion, picks a random Chennai location, and launches a coordinated multi-agent response.
  - **Multi-Incident**: Spawns **4 simultaneous randomized incidents** across Chennai to demonstrate resource contention and priority queueing.
  - **Pause / Resume & Reset**: Controls the live simulation loop or resets all incidents, 23 resources, and 12 agents cleanly.
  - **Status Pills**: Live `AI` (`READY`/`DEGRADED`), `Routing` (`OSRM`/`FALLBACK`), and simulation clock (`T+n`).
- **Map Layers & Visual Legend**:
  - **Translucent Circles**: `Red` = Heavy/Blocked traffic, `Amber` = Moderate traffic, `Blue` = Normal flow, `Green` = **Simulated Green Corridor Active**.
  - **SVG Role Markers**: Distinct vehicle and facility illustrations (zero text abbreviations) with hover tooltips and click popups showing Department, Resource, Status, Task, Availability, and ETA.
  - **Collapsible Visual Legend**: Compact bottom-left card mapping all 12 SVG icons to department labels.

---

### 4.3 Incidents (`Incidents`)
![URSAI Incidents View](docs/images/view-incidents.png)
- **What it does**: Lists all active and resolved incidents with search by ID/location, sorting (`Newest` / `Highest Priority`), Explainable Decision summaries, expandable per-department task lists, and manual **Mark Resolved & Release Units** controls.

---

### 4.4 Department Agents (`Department Agents`)
![URSAI Department Agents View](docs/images/view-agents.png)
- **What it does**: Displays all **12 Swarm Agents** in a searchable card grid with department icon, live status badge (`AVAILABLE`, `RESPONDING`, `WORKING`, `ON_SCENE`), assigned incident ID, free resource count, mission progress bar/ETA, and activation triggers.

---

### 4.5 Resource Management (`Resource Management`)
![URSAI Resource Management View](docs/images/view-resources.png)
- **What it does**: Provides a filterable table (`All` / `Available` / `Assigned`) of all **23 simulated fleet and command units**, plus a **Resource Conflicts Detected** banner whenever simultaneous incidents contend for limited units.

---

### 4.6 Digital Twin (`Digital Twin`)
![URSAI Digital Twin View](docs/images/view-digital-twin.png)
- **What it does**: Lets operators adjust simulated **Weather Conditions** (`CLEAR`, `OVERCAST`, `HEAVY_RAIN`, `CYCLONE_ALERT`) and inspect real-time simulated capacity across **10 Chennai Hospitals**, **6 Traffic Zones**, and **8 Utility/Comms Infrastructure Nodes**.

---

### 4.7 Scenario Simulator (`Scenario Simulator`)
![URSAI Scenario Simulator View](docs/images/view-simulator.png)
- **What it does**: Offers a **Manual Configuration** builder (8 incident categories, 20 Chennai locations, severity, affected people) alongside a **Reproducible Seeded Generator** (Mulberry32 PRNG) so any scenario seed can be replayed identically.

---

### 4.8 Predictions (`Predictions`)
![URSAI Predictions View](docs/images/view-predictions.png)
- **What it does**: Computes transparent, rule-based and simulated-load pressure forecasts (0–100 score + confidence level + inputs used) for **Emergency Resource Demand**, **Hospital Capacity Pressure**, **Traffic Corridor Pressure**, and **Infrastructure & Weather Risk**.

---

### 4.9 Analytics (`Analytics`)
![URSAI Analytics View](docs/images/view-analytics.png)
- **What it does**: Displays live KPI cards and custom SVG data visualizations—**Department Activation Frequency (Bar Chart)**, **Incident Severity Distribution (Donut Chart)**, and **Historical Response Time (Line Chart)**—with severity filtering.

---

### 4.10 What-If Laboratory (`What-If Laboratory`)
![URSAI What-If Laboratory View](docs/images/view-what-if.png)
- **What it does**: Runs isolated **Baseline vs. Alternative** perturbation experiments without affecting active map missions (e.g., *Primary Hospitals Unavailable*, *Ambulance Fleet Shortage*, *Heavy Congestion*, *Simultaneous AI + OSRM Failure*, *Cyclone Alert*).

---

### 4.11 Stress Testing (`Stress Testing`)
![URSAI Stress Testing View](docs/images/view-stress-test.png)
- **What it does**: Executes a **10-Cycle Chaos & Multi-Incident Stress Suite** (50 total incidents with forced AI and OSRM failures) to verify zero duplicate resource assignments and 100% deterministic fallback stability.

---

### 4.12 Event History (`Event History`)
![URSAI Event History View](docs/images/view-events.png)
- **What it does**: Searchable, type-filterable audit log of all deduplicated Event Bus messages (`INCIDENT_DETECTED`, `DECISION_CREATED`, `RESOURCE_ASSIGNED`, `GREEN_CORRIDOR_ACTIVATED`, `ROUTE_UPDATED`, `TASK_COMPLETED`, `INCIDENT_RESOLVED`).

---

### 4.13 Settings (`Settings`)
![URSAI Settings View](docs/images/view-settings.png)
- **What it does**: Provides simulation speed multipliers (`1x`, `2x`, `5x`), chaos fault-injection toggles (*Force Gemini AI Failure*, *Force OSRM Routing Failure*, *Mark All Hospitals Unavailable*), persisted history clearing, and operational boundary notices.

---

## 5. The 12 Department Agents & Activation Matrix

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

## 6. Deploying to Vercel

URSAI is built to deploy cleanly on **Vercel** with zero external database setup:
- **Serverless API Routes**: `/api/ai/analyze` and `/api/routing` export `maxDuration = 15` and run as standard Node.js Serverless Functions.
- **Client-Safe State**: Simulation runs in-memory on the client with `localStorage` persistence (`ursai_evaluations_v1`), requiring no filesystem writes.
- **Static & Image Config**: `next.config.ts` sets `images: { unoptimized: true }` and `package.json` specifies `"engines": { "node": ">=20.0.0" }`.

### Steps to Deploy on Vercel
1. Import `GLITCHGLORY-7/URSAI` into [Vercel](https://vercel.com/new).
2. *(Optional)* Add Environment Variables in **Project Settings → Environment Variables**:
   - `GEMINI_API_KEY`: Your Google Gemini API key (if omitted, URSAI runs in deterministic fallback mode).
   - `GEMINI_MODEL`: `gemini-2.5-flash` (default).
3. Click **Deploy** — Vercel automatically runs `npm run build` (`next build`).

---

## 7. Local Development & Configuration

```bash
npm install
cp .env.example .env.local   # Optional: set GEMINI_API_KEY
npm run dev
```
Open **http://localhost:3000**.

---

## 8. Automated Testing & Verification

```bash
npm test            # 7 automated test groups covering 10 core scenarios
npx tsc --noEmit    # TypeScript strict type checking
npm run lint        # ESLint verification
npm run build       # Next.js production build
```

---

## 9. Operational Boundaries & Roadmap

- **Simulation Only**: URSAI does **not** dispatch real ambulances, control real traffic signals, reserve real hospital beds, or operate power/water utilities.
- **Planned Real-World Integrations**: Authorized CCTV computer-vision incident feeds, live 108 EMS AVL telemetry, real hospital bed APIs, and authenticated operator RBAC.
