"use client";

import { useState } from "react";
import {
  Activity,
  Ambulance,
  Building2,
  ChevronDown,
  ChevronUp,
  CloudRain,
  Droplets,
  Flame,
  HardHat,
  Radio,
  Search,
  Shield,
  Siren,
  TrafficCone,
  Zap as ZapIcon,
} from "lucide-react";
import { CHENNAI_LOCATIONS } from "@/data/chennai";
import { ALL_DEPARTMENT_IDS, DEPARTMENT_REGISTRY } from "@/departments/registry";
import { summarizeLearningEvaluations } from "@/learning/learningEngine";
import { generatePredictionReport } from "@/prediction/predictionEngine";
import { generateSeededScenario } from "@/simulation/scenarioGenerator";
import { runStressAndRepeatabilitySuite } from "@/simulation/stressTester";
import { runWhatIfComparison, type WhatIfPreset } from "@/simulation/whatIfEngine";
import type {
  Coordinates,
  DepartmentId,
  DigitalTwinState,
  IncidentCategory,
  NavSection,
  SeverityLevel,
  WeatherCondition,
  WhatIfDelta,
  StressTestResult,
} from "@/types/ursai";

interface SecondaryViewProps {
  section: Exclude<NavSection, "command-center">;
  state: DigitalTwinState;
  isDispatching: boolean;
  onDispatchIncident: (input: {
    category: IncidentCategory;
    locationName: string;
    coordinates: Coordinates;
    severity: SeverityLevel;
    affectedPeople?: number;
  }) => Promise<unknown>;
  onResolveIncident: (id: string) => void;
  onSetWeather: (w: WeatherCondition) => void;
  onSetSpeed: (s: number) => void;
  onToggleChaos: (f: "forceAiFailure" | "forceRoutingFailure" | "disableHospitals") => void;
  onClearEvaluations: () => void;
}

const DEPT_ICONS: Record<DepartmentId, typeof Ambulance> = {
  EMS: Ambulance,
  POLICE: Shield,
  FIRE_RESCUE: Flame,
  TRAFFIC: TrafficCone,
  HOSPITAL: Activity,
  DISASTER_MANAGEMENT: Siren,
  PUBLIC_WORKS: HardHat,
  ELECTRICITY: ZapIcon,
  WATER_SEWERAGE: Droplets,
  WEATHER_ENV: CloudRain,
  EMERGENCY_COMMS: Radio,
  CITY_ADMIN: Building2,
};

function severityBadgeClass(sev: SeverityLevel): string {
  switch (sev) {
    case "CRITICAL":
      return "bg-[#FEE2E2] text-[#DC2626] border-[#FECACA]";
    case "HIGH":
      return "bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]";
    case "MEDIUM":
      return "bg-[#DBEAFE] text-[#2563EB] border-[#BFDBFE]";
    case "LOW":
      return "bg-[#CCFBF1] text-[#0D9488] border-[#99F6E4]";
  }
}

export function SecondaryViews({
  section,
  state,
  isDispatching,
  onDispatchIncident,
  onResolveIncident,
  onSetWeather,
  onSetSpeed,
  onToggleChaos,
  onClearEvaluations,
}: SecondaryViewProps) {
  // Search, sort & expand states
  const [incidentSearch, setIncidentSearch] = useState("");
  const [incidentSort, setIncidentSort] = useState<"NEWEST" | "PRIORITY">("NEWEST");
  const [expandedIncidentId, setExpandedIncidentId] = useState<string | null>(null);
  const [agentSearch, setAgentSearch] = useState("");
  const [resourceFilter, setResourceFilter] = useState<"ALL" | "AVAILABLE" | "ASSIGNED">("ALL");

  // Scenario Simulator state
  const [simCategory, setSimCategory] = useState<IncidentCategory>("ROAD_ACCIDENT");
  const [simLocIdx, setSimLocIdx] = useState(0);
  const [simSeverity, setSimSeverity] = useState<SeverityLevel>("HIGH");
  const [simPeople, setSimPeople] = useState(4);
  const [seedInput, setSeedInput] = useState(42);

  // What-If Lab state
  const [whatIfPreset, setWhatIfPreset] = useState<WhatIfPreset>("HOSPITAL_OFFLINE");
  const [whatIfResult, setWhatIfResult] = useState<WhatIfDelta | null>(null);

  // Stress Test state
  const [stressResult, setStressResult] = useState<StressTestResult | null>(null);

  // Event & Analytics filters
  const [eventFilter, setEventFilter] = useState("ALL");
  const [eventSearch, setEventSearch] = useState("");
  const [analyticsSeverityFilter, setAnalyticsSeverityFilter] = useState<string>("ALL");

  if (section === "incidents") {
    const filtered = state.incidents
      .filter(
        (inc) =>
          inc.title.toLowerCase().includes(incidentSearch.toLowerCase()) ||
          inc.id.toLowerCase().includes(incidentSearch.toLowerCase()) ||
          inc.locationName.toLowerCase().includes(incidentSearch.toLowerCase())
      )
      .sort((a, b) =>
        incidentSort === "PRIORITY"
          ? b.priority - a.priority
          : b.createdAt.localeCompare(a.createdAt)
      );

    return (
      <section aria-label="Incident Management" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-[#172033]">
              Incident Management ({filtered.length})
            </h2>
            <p className="text-xs text-[#64748B]">
              Active and resolved urban emergency incidents in the Chennai Digital Twin
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                className="h-3.5 w-3.5 text-[#64748B] absolute left-2.5 top-2.5"
                aria-hidden="true"
              />
              <label htmlFor="inc-search" className="sr-only">
                Search incidents
              </label>
              <input
                id="inc-search"
                type="text"
                value={incidentSearch}
                onChange={(e) => setIncidentSearch(e.target.value)}
                placeholder="Search ID or location..."
                className="pl-8 pr-3 py-1.5 text-xs bg-[#FFFFFF] border border-[#E5EAF1] rounded-lg text-[#172033] focus:outline-none focus:border-[#2563EB]"
              />
            </div>
            <label htmlFor="inc-sort" className="sr-only">
              Sort incidents
            </label>
            <select
              id="inc-sort"
              value={incidentSort}
              onChange={(e) => setIncidentSort(e.target.value as "NEWEST" | "PRIORITY")}
              className="text-xs bg-[#FFFFFF] border border-[#E5EAF1] rounded-lg px-2.5 py-1.5 text-[#172033]"
            >
              <option value="NEWEST">Sort: Newest</option>
              <option value="PRIORITY">Sort: Highest Priority</option>
            </select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center rounded-xl border border-[#E5EAF1] bg-[#FFFFFF] text-sm text-[#64748B] shadow-sm">
            No matching incidents. Use the Command Center quick buttons or Scenario Simulator to generate one.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filtered.map((inc) => {
              const plan = state.plans[inc.id];
              const isExpanded = expandedIncidentId === inc.id;
              return (
                <div
                  key={inc.id}
                  className="p-4 rounded-xl border border-[#E5EAF1] bg-[#FFFFFF] shadow-sm space-y-3 transition hover:border-[#60A5FA]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-mono font-semibold text-[#2563EB]">
                        {inc.id}
                      </span>
                      <h3 className="font-semibold text-[#172033]">{inc.title}</h3>
                      <p className="text-xs text-[#64748B]">
                        {inc.locationName} · Affected (sim): {inc.affectedPeople} · Priority P
                        {inc.priority}
                      </p>
                    </div>
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${severityBadgeClass(
                        inc.severity
                      )}`}
                    >
                      {inc.severity} · {inc.status}
                    </span>
                  </div>

                  <div className="text-xs text-[#172033]">
                    <span className="text-[#64748B] font-medium">Activated Departments:</span>{" "}
                    {inc.assignedDepartments.join(", ") || "None"}
                  </div>

                  {plan && (
                    <div className="text-xs text-[#64748B] bg-[#F7F9FC] p-3 rounded-lg border border-[#E5EAF1]">
                      {plan.explanation}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedIncidentId(isExpanded ? null : inc.id)
                      }
                      className="text-xs font-medium text-[#2563EB] hover:underline flex items-center gap-1"
                    >
                      {isExpanded ? (
                        <>
                          Hide Details <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </>
                      ) : (
                        <>
                          Inspect Tasks &amp; History{" "}
                          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </>
                      )}
                    </button>

                    {inc.status !== "RESOLVED" && (
                      <button
                        type="button"
                        onClick={() => onResolveIncident(inc.id)}
                        className="text-xs px-3 py-1.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white font-medium transition"
                      >
                        Mark Resolved &amp; Release Units
                      </button>
                    )}
                  </div>

                  {isExpanded && plan && (
                    <div className="pt-2 border-t border-[#E5EAF1] space-y-1.5 text-xs">
                      <div className="font-semibold text-[#172033]">Department Tasks:</div>
                      {plan.tasks.map((t) => (
                        <div
                          key={t.id}
                          className="flex items-center justify-between text-[#64748B] bg-[#F7F9FC] px-2.5 py-1.5 rounded"
                        >
                          <span>
                            <strong className="text-[#172033]">{t.departmentId}:</strong>{" "}
                            {t.description}
                          </span>
                          <span className="font-mono text-[11px]">{t.status}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    );
  }

  if (section === "agents") {
    const filteredDepts = ALL_DEPARTMENT_IDS.filter((id) => {
      const a = state.agents[id];
      return (
        a.departmentName.toLowerCase().includes(agentSearch.toLowerCase()) ||
        id.toLowerCase().includes(agentSearch.toLowerCase())
      );
    });

    return (
      <section aria-label="Department Agents" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-[#172033]">
              Department Agents (12 Swarm Units)
            </h2>
            <p className="text-xs text-[#64748B]">
              Each agent manages department capabilities, task execution, and Swarm Coordinator events
            </p>
          </div>
          <div className="relative">
            <Search
              className="h-3.5 w-3.5 text-[#64748B] absolute left-2.5 top-2.5"
              aria-hidden="true"
            />
            <label htmlFor="agt-search" className="sr-only">
              Search department agents
            </label>
            <input
              id="agt-search"
              type="text"
              value={agentSearch}
              onChange={(e) => setAgentSearch(e.target.value)}
              placeholder="Filter departments..."
              className="pl-8 pr-3 py-1.5 text-xs bg-[#FFFFFF] border border-[#E5EAF1] rounded-lg text-[#172033] focus:outline-none focus:border-[#2563EB]"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredDepts.map((deptId) => {
            const agent = state.agents[deptId];
            const def = DEPARTMENT_REGISTRY[deptId];
            const Icon = DEPT_ICONS[deptId];
            const deptResources = state.resources.filter((r) => r.departmentId === deptId);
            const freeCount = deptResources.filter((r) => r.available).length;
            const progressPct =
              agent.status === "AVAILABLE"
                ? 0
                : agent.status === "ON_SCENE" || agent.status === "WORKING"
                ? 75
                : agent.status === "COMPLETED"
                ? 100
                : 40;

            return (
              <div
                key={agent.id}
                className="p-4 rounded-xl border border-[#E5EAF1] bg-[#FFFFFF] shadow-sm space-y-3 transition hover:border-[#60A5FA]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="h-9 w-9 rounded-lg bg-[#EFF6FF] border border-[#DBEAFE] flex items-center justify-center text-[#2563EB]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-[#172033]">
                        {agent.departmentName}
                      </h3>
                      <span className="font-mono text-[11px] text-[#64748B]">{agent.id}</span>
                    </div>
                  </div>
                  <span
                    className={`text-[11px] px-2 py-0.5 rounded-full font-semibold border ${
                      agent.status === "AVAILABLE"
                        ? "bg-[#DCFCE7] text-[#16A34A] border-[#BBF7D0]"
                        : "bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]"
                    }`}
                  >
                    {agent.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs bg-[#F7F9FC] p-2.5 rounded-lg border border-[#E5EAF1]">
                  <div>
                    <div className="text-[11px] text-[#64748B]">Assigned Incident</div>
                    <div className="font-mono font-semibold text-[#172033]">
                      {agent.assignedIncidentId ?? "Idle"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#64748B]">Resources Free</div>
                    <div className="font-semibold text-[#172033]">
                      {freeCount} / {deptResources.length}
                    </div>
                  </div>
                </div>

                <p className="text-xs text-[#172033] line-clamp-2">
                  <span className="text-[#64748B]">Task:</span>{" "}
                  {agent.currentTask ?? "Standing by for Swarm Coordinator assignment"}
                </p>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                    <span>Mission Progress</span>
                    <span>
                      {agent.etaSeconds !== null
                        ? `ETA ${Math.round(agent.etaSeconds / 60)}m`
                        : `${progressPct}%`}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#E5EAF1] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#2563EB] transition-all"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>

                <div className="text-[11px] text-[#64748B] pt-1 border-t border-[#E5EAF1]">
                  <strong>Triggers:</strong> {def.activationConditions}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  if (section === "resources") {
    const filteredResources = state.resources.filter((r) =>
      resourceFilter === "ALL"
        ? true
        : resourceFilter === "AVAILABLE"
        ? r.available
        : !r.available
    );

    return (
      <section aria-label="Resource Management" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-[#172033]">
              Resource Management ({filteredResources.length} Units)
            </h2>
            <p className="text-xs text-[#64748B]">
              Simulated emergency fleet, crew availability, and priority conflict resolution
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="res-filter" className="sr-only">
              Filter resource availability
            </label>
            <select
              id="res-filter"
              value={resourceFilter}
              onChange={(e) =>
                setResourceFilter(e.target.value as "ALL" | "AVAILABLE" | "ASSIGNED")
              }
              className="text-xs bg-[#FFFFFF] border border-[#E5EAF1] rounded-lg px-2.5 py-1.5 text-[#172033]"
            >
              <option value="ALL">All Units ({state.resources.length})</option>
              <option value="AVAILABLE">Available Only</option>
              <option value="ASSIGNED">Assigned Only</option>
            </select>
          </div>
        </div>

        {state.conflicts.length > 0 && (
          <div className="p-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] space-y-1.5">
            <h3 className="text-sm font-semibold text-[#DC2626]">
              Resource Conflicts Detected ({state.conflicts.length})
            </h3>
            {state.conflicts.slice(0, 5).map((c) => (
              <p key={c.id} className="text-xs text-[#991B1B]">
                <strong>[{c.departmentId}]</strong> {c.reason} → {c.resolution}
              </p>
            ))}
          </div>
        )}

        <div className="overflow-x-auto rounded-xl border border-[#E5EAF1] bg-[#FFFFFF] shadow-sm">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F7F9FC] text-[#64748B] uppercase border-b border-[#E5EAF1]">
              <tr>
                <th className="p-3 font-semibold">ID</th>
                <th className="p-3 font-semibold">Unit</th>
                <th className="p-3 font-semibold">Department</th>
                <th className="p-3 font-semibold">Status</th>
                <th className="p-3 font-semibold">Assigned Incident</th>
                <th className="p-3 font-semibold">Task</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5EAF1]">
              {filteredResources.map((r) => (
                <tr key={r.id} className="hover:bg-[#F7F9FC] transition">
                  <td className="p-3 font-mono font-semibold text-[#2563EB]">{r.id}</td>
                  <td className="p-3 font-medium text-[#172033]">{r.name}</td>
                  <td className="p-3 text-[#64748B]">{r.departmentId}</td>
                  <td className="p-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                        r.available
                          ? "bg-[#DCFCE7] text-[#16A34A] border-[#BBF7D0]"
                          : "bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]"
                      }`}
                    >
                      {r.available ? "AVAILABLE" : "ASSIGNED"}
                    </span>
                  </td>
                  <td className="p-3 font-mono text-[#172033]">
                    {r.assignedIncidentId ?? "—"}
                  </td>
                  <td className="p-3 text-[#64748B]">{r.currentTask ?? "Standby"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  if (section === "digital-twin") {
    return (
      <section aria-label="Digital Twin" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-[#172033]">
              Digital Twin — {state.city}
            </h2>
            <p className="text-xs text-[#64748B]">
              Simulated hospital capacity, traffic corridors, weather, and utility infrastructure
            </p>
          </div>
          <div className="flex items-center gap-2 bg-[#FFFFFF] border border-[#E5EAF1] rounded-lg px-3 py-1.5 shadow-sm">
            <label htmlFor="dt-weather" className="text-xs font-medium text-[#64748B]">
              Weather Condition:
            </label>
            <select
              id="dt-weather"
              value={state.weather}
              onChange={(e) => onSetWeather(e.target.value as WeatherCondition)}
              className="text-xs font-semibold text-[#172033] bg-transparent focus:outline-none"
            >
              <option value="CLEAR">CLEAR</option>
              <option value="OVERCAST">OVERCAST</option>
              <option value="HEAVY_RAIN">HEAVY_RAIN</option>
              <option value="CYCLONE_ALERT">CYCLONE_ALERT</option>
            </select>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="p-4 rounded-xl border border-[#E5EAF1] bg-[#FFFFFF] shadow-sm space-y-3">
            <h3 className="text-sm font-semibold text-[#172033]">
              Simulated Hospitals ({state.hospitals.length})
            </h3>
            {state.hospitals.map((h) => (
              <div
                key={h.id}
                className="flex items-center justify-between text-xs p-3 rounded-lg bg-[#F7F9FC] border border-[#E5EAF1]"
              >
                <div>
                  <div className="font-semibold text-[#172033]">{h.name}</div>
                  <div className="text-[#64748B]">
                    Beds: {h.availableBeds}/{h.totalBeds} · ICU: {h.availableIcuBeds}/{h.icuBeds}
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full font-semibold border ${
                    h.status === "UNAVAILABLE"
                      ? "bg-[#FEE2E2] text-[#DC2626] border-[#FECACA]"
                      : "bg-[#DCFCE7] text-[#16A34A] border-[#BBF7D0]"
                  }`}
                >
                  {h.status}
                </span>
              </div>
            ))}
          </div>

          <div className="p-4 rounded-xl border border-[#E5EAF1] bg-[#FFFFFF] shadow-sm space-y-3">
            <h3 className="text-sm font-semibold text-[#172033]">
              Traffic Zones &amp; Infrastructure Nodes
            </h3>
            {state.trafficZones.map((tz) => (
              <div
                key={tz.id}
                className="flex items-center justify-between text-xs p-3 rounded-lg bg-[#F7F9FC] border border-[#E5EAF1]"
              >
                <span className="font-medium text-[#172033]">{tz.area}</span>
                <span
                  className={`font-semibold ${
                    tz.greenCorridorActive ? "text-[#16A34A]" : "text-[#64748B]"
                  }`}
                >
                  {tz.condition}
                  {tz.greenCorridorActive ? " · GREEN CORRIDOR" : ""}
                </span>
              </div>
            ))}
            {state.infrastructure.map((inf) => (
              <div
                key={inf.id}
                className="flex items-center justify-between text-xs p-3 rounded-lg bg-[#F7F9FC] border border-[#E5EAF1]"
              >
                <span className="font-medium text-[#172033]">{inf.name}</span>
                <span className="font-semibold text-[#0D9488]">
                  {inf.status} ({inf.loadPct}% load)
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (section === "simulator") {
    return (
      <section aria-label="Scenario Simulator" className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold text-[#172033]">
            Scenario Simulator (Chennai)
          </h2>
          <p className="text-xs text-[#64748B]">
            Configure custom urban emergencies or generate reproducible seeded scenarios
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="p-5 rounded-xl border border-[#E5EAF1] bg-[#FFFFFF] shadow-sm space-y-4">
            <h3 className="text-sm font-semibold text-[#172033]">Manual Configuration</h3>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label htmlFor="sim-cat" className="block font-medium text-[#64748B] mb-1">
                  Incident Type
                </label>
                <select
                  id="sim-cat"
                  value={simCategory}
                  onChange={(e) => setSimCategory(e.target.value as IncidentCategory)}
                  className="w-full bg-[#F7F9FC] border border-[#E5EAF1] rounded-lg px-2.5 py-2 text-[#172033]"
                >
                  <option value="ROAD_ACCIDENT">Road Accident</option>
                  <option value="BUILDING_FIRE">Building Fire</option>
                  <option value="URBAN_FLOOD">Urban Flood</option>
                  <option value="ROAD_BLOCKAGE">Road Blockage</option>
                  <option value="ELECTRICAL_INCIDENT">Electrical Incident</option>
                  <option value="WATER_FAILURE">Water Failure</option>
                  <option value="HAZARDOUS_ENV">Hazardous Environment</option>
                  <option value="MAJOR_DISASTER">Major Urban Disaster</option>
                </select>
              </div>
              <div>
                <label htmlFor="sim-loc" className="block font-medium text-[#64748B] mb-1">
                  Chennai Location
                </label>
                <select
                  id="sim-loc"
                  value={simLocIdx}
                  onChange={(e) => setSimLocIdx(Number(e.target.value))}
                  className="w-full bg-[#F7F9FC] border border-[#E5EAF1] rounded-lg px-2.5 py-2 text-[#172033]"
                >
                  {CHENNAI_LOCATIONS.map((loc, idx) => (
                    <option key={loc.name} value={idx}>
                      {loc.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="sim-sev" className="block font-medium text-[#64748B] mb-1">
                  Severity
                </label>
                <select
                  id="sim-sev"
                  value={simSeverity}
                  onChange={(e) => setSimSeverity(e.target.value as SeverityLevel)}
                  className="w-full bg-[#F7F9FC] border border-[#E5EAF1] rounded-lg px-2.5 py-2 text-[#172033]"
                >
                  <option value="LOW">LOW</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="HIGH">HIGH</option>
                  <option value="CRITICAL">CRITICAL</option>
                </select>
              </div>
              <div>
                <label htmlFor="sim-ppl" className="block font-medium text-[#64748B] mb-1">
                  Affected People (Sim)
                </label>
                <input
                  id="sim-ppl"
                  type="number"
                  min={0}
                  max={200}
                  value={simPeople}
                  onChange={(e) => setSimPeople(Number(e.target.value))}
                  className="w-full bg-[#F7F9FC] border border-[#E5EAF1] rounded-lg px-2.5 py-2 text-[#172033]"
                />
              </div>
            </div>
            <button
              type="button"
              disabled={isDispatching}
              onClick={() =>
                onDispatchIncident({
                  category: simCategory,
                  locationName: CHENNAI_LOCATIONS[simLocIdx].name,
                  coordinates: CHENNAI_LOCATIONS[simLocIdx].coordinates,
                  severity: simSeverity,
                  affectedPeople: simPeople,
                })
              }
              className="px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold disabled:opacity-50 transition"
            >
              {isDispatching ? "Dispatching..." : "Launch Configured Incident"}
            </button>
          </div>

          <div className="p-5 rounded-xl border border-[#E5EAF1] bg-[#FFFFFF] shadow-sm space-y-4">
            <h3 className="text-sm font-semibold text-[#172033]">
              Reproducible Seeded Generator
            </h3>
            <p className="text-xs text-[#64748B]">
              Uses a deterministic Mulberry32 PRNG seed so scenarios can be replayed identically.
            </p>
            <div className="flex items-end gap-3">
              <div>
                <label htmlFor="sim-seed" className="block text-xs font-medium text-[#64748B] mb-1">
                  Random Seed
                </label>
                <input
                  id="sim-seed"
                  type="number"
                  value={seedInput}
                  onChange={(e) => setSeedInput(Number(e.target.value))}
                  className="bg-[#F7F9FC] border border-[#E5EAF1] rounded-lg px-3 py-2 text-xs text-[#172033] w-32"
                />
              </div>
              <button
                type="button"
                disabled={isDispatching}
                onClick={() => {
                  const cfg = generateSeededScenario(seedInput);
                  onSetWeather(cfg.weather);
                  onDispatchIncident({
                    category: cfg.category,
                    locationName: cfg.locationName,
                    coordinates: cfg.coordinates,
                    severity: cfg.severity,
                    affectedPeople: cfg.affectedPeople,
                  });
                }}
                className="px-4 py-2 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold transition"
              >
                Generate &amp; Run Seed #{seedInput}
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (section === "predictions") {
    const prediction = generatePredictionReport(state);
    return (
      <section aria-label="Predictions" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-semibold text-[#172033]">
              Predictive Pressure Analysis
            </h2>
            <p className="text-xs text-[#64748B]">
              Deterministic &amp; simulated-load estimates across fleet, hospitals, traffic, and grid
            </p>
          </div>
          <span
            className={`text-xs font-semibold px-3 py-1 rounded-full border ${severityBadgeClass(
              prediction.overallBottleneckRisk
            )}`}
          >
            Overall Bottleneck Risk: {prediction.overallBottleneckRisk}
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {prediction.items.map((item) => (
            <div
              key={item.metric}
              className="p-5 rounded-xl border border-[#E5EAF1] bg-[#FFFFFF] shadow-sm space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#172033]">{item.metric}</h3>
                <span className="text-xs font-mono font-semibold text-[#2563EB]">
                  {item.pressureScore}/100 ({item.confidence})
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-[#E5EAF1] overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    item.pressureScore >= 75
                      ? "bg-[#DC2626]"
                      : item.pressureScore >= 45
                      ? "bg-[#D97706]"
                      : "bg-[#0D9488]"
                  }`}
                  style={{ width: `${item.pressureScore}%` }}
                />
              </div>
              <p className="text-xs text-[#172033]">{item.predictedOutcome}</p>
              <p className="text-[11px] text-[#64748B]">
                Method: {item.method} · Inputs: {item.inputsUsed.join(" | ")}
              </p>
            </div>
          ))}
        </div>

        <div className="p-3.5 rounded-xl border border-[#E5EAF1] bg-[#FFFFFF] text-xs text-[#64748B]">
          {prediction.disclaimer}
        </div>
      </section>
    );
  }

  if (section === "analytics") {
    const filteredEvals =
      analyticsSeverityFilter === "ALL"
        ? state.evaluations
        : state.evaluations.filter((e) => e.severity === analyticsSeverityFilter);
    const learning = summarizeLearningEvaluations(filteredEvals);

    // Real data for Donut Chart (Incident Severity Distribution)
    const sevCounts = {
      CRITICAL: state.incidents.filter((i) => i.severity === "CRITICAL").length,
      HIGH: state.incidents.filter((i) => i.severity === "HIGH").length,
      MEDIUM: state.incidents.filter((i) => i.severity === "MEDIUM").length,
      LOW: state.incidents.filter((i) => i.severity === "LOW").length,
    };
    const totalInc = Math.max(1, state.incidents.length);
    const sevSegments = [
      { label: "CRITICAL", count: sevCounts.CRITICAL, color: "#DC2626" },
      { label: "HIGH", count: sevCounts.HIGH, color: "#D97706" },
      { label: "MEDIUM", count: sevCounts.MEDIUM, color: "#2563EB" },
      { label: "LOW", count: sevCounts.LOW, color: "#0D9488" },
    ];

    // Real data for Line Chart (Last 8 evaluations response time)
    const recentEvals = filteredEvals.slice(0, 8).reverse();
    const maxResp = Math.max(180, ...recentEvals.map((e) => e.responseTimeSeconds));

    return (
      <section aria-label="Analytics" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-semibold text-[#172033]">
              Simulation &amp; Learning Analytics
            </h2>
            <p className="text-xs text-[#64748B]">
              Real-time metrics derived from completed missions and active Digital Twin state
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="an-sev" className="text-xs font-medium text-[#64748B]">
              Filter Severity:
            </label>
            <select
              id="an-sev"
              value={analyticsSeverityFilter}
              onChange={(e) => setAnalyticsSeverityFilter(e.target.value)}
              className="text-xs bg-[#FFFFFF] border border-[#E5EAF1] rounded-lg px-2.5 py-1.5 text-[#172033]"
            >
              <option value="ALL">ALL</option>
              <option value="LOW">LOW</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="HIGH">HIGH</option>
              <option value="CRITICAL">CRITICAL</option>
            </select>
          </div>
        </div>

        {/* Metric Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="p-4 rounded-xl border border-[#E5EAF1] bg-[#FFFFFF] shadow-sm">
            <div className="text-xs text-[#64748B]">Evaluated Missions (Sim)</div>
            <div className="text-2xl font-bold text-[#172033] mt-1">
              {learning.totalEvaluated}
            </div>
          </div>
          <div className="p-4 rounded-xl border border-[#E5EAF1] bg-[#FFFFFF] shadow-sm">
            <div className="text-xs text-[#64748B]">Avg Simulated Response</div>
            <div className="text-2xl font-bold text-[#2563EB] mt-1">
              {learning.avgResponseSeconds}s
            </div>
          </div>
          <div className="p-4 rounded-xl border border-[#E5EAF1] bg-[#FFFFFF] shadow-sm">
            <div className="text-xs text-[#64748B]">Resource Conflicts</div>
            <div className="text-2xl font-bold text-[#D97706] mt-1">
              {learning.totalConflicts}
            </div>
          </div>
          <div className="p-4 rounded-xl border border-[#E5EAF1] bg-[#FFFFFF] shadow-sm">
            <div className="text-xs text-[#64748B]">Fallback Rate</div>
            <div className="text-2xl font-bold text-[#0D9488] mt-1">
              {learning.fallbackRatePct}%
            </div>
          </div>
        </div>

        {/* Charts Row: Bar Chart + Donut Chart + Line Chart */}
        <div className="grid gap-4 lg:grid-cols-3">
          {/* Bar Chart: Most Activated Departments */}
          <div className="p-4 rounded-xl border border-[#E5EAF1] bg-[#FFFFFF] shadow-sm space-y-3">
            <h3 className="text-sm font-semibold text-[#172033]">
              Department Activation Frequency
            </h3>
            {learning.mostActivatedDepartments.length === 0 ? (
              <p className="text-xs text-[#64748B] py-8 text-center">
                Complete a mission to populate department activation bars.
              </p>
            ) : (
              <div className="space-y-2.5">
                {learning.mostActivatedDepartments.map((d) => {
                  const pct = Math.min(
                    100,
                    Math.round((d.count / Math.max(1, learning.totalEvaluated)) * 100)
                  );
                  return (
                    <div key={d.departmentId} className="space-y-1 text-xs">
                      <div className="flex justify-between text-[#172033]">
                        <span className="font-medium">{d.departmentId}</span>
                        <span className="text-[#64748B]">{d.count}x</span>
                      </div>
                      <div className="h-2 rounded-full bg-[#F7F9FC] border border-[#E5EAF1] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#2563EB]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Donut Chart: Incident Severity Distribution */}
          <div className="p-4 rounded-xl border border-[#E5EAF1] bg-[#FFFFFF] shadow-sm space-y-3">
            <h3 className="text-sm font-semibold text-[#172033]">
              Incident Severity Distribution
            </h3>
            <div className="flex items-center gap-5 py-2">
              <svg
                width="110"
                height="110"
                viewBox="0 0 42 42"
                role="img"
                aria-label="Incident severity donut chart"
              >
                <circle
                  cx="21"
                  cy="21"
                  r="15.915"
                  fill="transparent"
                  stroke="#E5EAF1"
                  strokeWidth="5"
                />
                {(() => {
                  let offset = 25;
                  return sevSegments.map((seg) => {
                    const pct = (seg.count / totalInc) * 100;
                    if (pct <= 0) return null;
                    const el = (
                      <circle
                        key={seg.label}
                        cx="21"
                        cy="21"
                        r="15.915"
                        fill="transparent"
                        stroke={seg.color}
                        strokeWidth="5"
                        strokeDasharray={`${pct} ${100 - pct}`}
                        strokeDashoffset={offset}
                      />
                    );
                    offset -= pct;
                    return el;
                  });
                })()}
                <text
                  x="21"
                  y="22.5"
                  textAnchor="middle"
                  className="fill-[#172033] text-[7px] font-bold"
                >
                  {state.incidents.length}
                </text>
              </svg>
              <div className="space-y-1.5 text-xs">
                {sevSegments.map((s) => (
                  <div key={s.label} className="flex items-center gap-2 text-[#172033]">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: s.color }}
                    />
                    <span>
                      {s.label}: <strong>{s.count}</strong>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Line Chart: Simulated Response Time Trend */}
          <div className="p-4 rounded-xl border border-[#E5EAF1] bg-[#FFFFFF] shadow-sm space-y-3">
            <h3 className="text-sm font-semibold text-[#172033]">
              Historical Response Time (s)
            </h3>
            {recentEvals.length < 2 ? (
              <p className="text-xs text-[#64748B] py-8 text-center">
                Complete at least 2 missions to plot response time trend.
              </p>
            ) : (
              <svg
                viewBox="0 0 240 100"
                className="w-full h-28"
                role="img"
                aria-label="Historical simulated response time line chart"
              >
                <polyline
                  fill="none"
                  stroke="#2563EB"
                  strokeWidth="2.5"
                  points={recentEvals
                    .map((ev, idx) => {
                      const x = 12 + (idx / (recentEvals.length - 1)) * 216;
                      const y = 85 - (ev.responseTimeSeconds / maxResp) * 70;
                      return `${x},${y}`;
                    })
                    .join(" ")}
                />
                {recentEvals.map((ev, idx) => {
                  const x = 12 + (idx / (recentEvals.length - 1)) * 216;
                  const y = 85 - (ev.responseTimeSeconds / maxResp) * 70;
                  return <circle key={ev.id} cx={x} cy={y} r="3" fill="#0D9488" />;
                })}
              </svg>
            )}
          </div>
        </div>

        <div className="p-3.5 rounded-xl border border-[#E5EAF1] bg-[#FFFFFF] text-xs text-[#64748B]">
          {learning.methodologyNote}
        </div>
      </section>
    );
  }

  if (section === "what-if") {
    return (
      <section aria-label="What-If Laboratory" className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold text-[#172033]">
            What-If Laboratory (Isolated Scenario Comparison)
          </h2>
          <p className="text-xs text-[#64748B]">
            Test perturbations against a baseline without mutating active Digital Twin missions
          </p>
        </div>

        <div className="p-4 rounded-xl border border-[#E5EAF1] bg-[#FFFFFF] shadow-sm flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="wi-preset" className="block text-xs font-medium text-[#64748B] mb-1">
              Perturbation Scenario
            </label>
            <select
              id="wi-preset"
              value={whatIfPreset}
              onChange={(e) => setWhatIfPreset(e.target.value as WhatIfPreset)}
              className="bg-[#F7F9FC] border border-[#E5EAF1] rounded-lg px-3 py-2 text-xs text-[#172033]"
            >
              <option value="HOSPITAL_OFFLINE">Primary Hospitals Unavailable</option>
              <option value="AMBULANCE_SHORTAGE">Ambulance Fleet Shortage (66% Busy)</option>
              <option value="HEAVY_CONGESTION">City-Wide Heavy Traffic Congestion</option>
              <option value="SECOND_INCIDENT">Simultaneous Critical Building Fire</option>
              <option value="AI_AND_OSRM_FAILURE">Simultaneous AI + OSRM Failure</option>
              <option value="SEVERE_WEATHER">Cyclone Alert Weather Deterioration</option>
            </select>
          </div>
          <button
            type="button"
            onClick={() => setWhatIfResult(runWhatIfComparison(whatIfPreset))}
            className="px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition"
          >
            Run Isolated Baseline vs Alternative
          </button>
        </div>

        {whatIfResult && (
          <div className="p-5 rounded-xl border border-[#BFDBFE] bg-[#FFFFFF] shadow-sm space-y-3">
            <h3 className="text-sm font-semibold text-[#2563EB]">
              {whatIfResult.scenarioName}
            </h3>
            <p className="text-xs text-[#172033]">{whatIfResult.summary}</p>
            <div className="grid gap-3 sm:grid-cols-3 text-xs">
              <div className="p-3 rounded-lg bg-[#F7F9FC] border border-[#E5EAF1]">
                <div className="text-[#64748B]">Max Route ETA</div>
                <div className="text-[#172033] font-semibold mt-0.5">
                  Base: {whatIfResult.baselineResponseSeconds}s → Alt:{" "}
                  {whatIfResult.alternativeResponseSeconds}s (
                  {whatIfResult.responseDeltaSeconds >= 0 ? "+" : ""}
                  {whatIfResult.responseDeltaSeconds}s)
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F9FC] border border-[#E5EAF1]">
                <div className="text-[#64748B]">Resource Conflicts</div>
                <div className="text-[#172033] font-semibold mt-0.5">
                  Base: {whatIfResult.baselineConflicts} → Alt:{" "}
                  {whatIfResult.alternativeConflicts}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F9FC] border border-[#E5EAF1]">
                <div className="text-[#64748B]">Mission Completion</div>
                <div className="text-[#172033] font-semibold mt-0.5">
                  Base: {whatIfResult.baselineSuccessRate}% → Alt:{" "}
                  {whatIfResult.alternativeSuccessRate}%
                </div>
              </div>
            </div>
            <div className="text-xs text-[#D97706] font-medium">
              <strong>Bottlenecks:</strong> {whatIfResult.bottlenecksDetected.join(" · ")}
            </div>
          </div>
        )}
      </section>
    );
  }

  if (section === "stress-test") {
    return (
      <section aria-label="Stress Testing" className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold text-[#172033]">
            Stress &amp; Resilience Testing Suite
          </h2>
          <p className="text-xs text-[#64748B]">
            Verify multi-incident resource contention, chaos fallbacks, and 10-cycle repeatability
          </p>
        </div>
        <div className="p-4 rounded-xl border border-[#E5EAF1] bg-[#FFFFFF] shadow-sm flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() =>
              setStressResult(
                runStressAndRepeatabilitySuite({
                  simultaneousIncidents: 5,
                  cycles: 10,
                  forceChaos: true,
                })
              )
            }
            className="px-4 py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold transition"
          >
            Run 10-Cycle Chaos &amp; Multi-Incident Stress Test (50 Incidents)
          </button>
          <span className="text-xs text-[#64748B]">
            Executes in isolated engine state without disrupting active map missions.
          </span>
        </div>

        {stressResult && (
          <div className="p-5 rounded-xl border border-[#E5EAF1] bg-[#FFFFFF] shadow-sm space-y-3">
            <div className="grid gap-3 sm:grid-cols-4 text-xs">
              <div className="p-3 rounded-lg bg-[#F7F9FC] border border-[#E5EAF1]">
                <div className="text-[#64748B]">Total Incidents</div>
                <div className="text-lg font-bold text-[#172033]">
                  {stressResult.incidentCount}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F9FC] border border-[#E5EAF1]">
                <div className="text-[#64748B]">Completed / Failed</div>
                <div className="text-lg font-bold text-[#16A34A]">
                  {stressResult.completedMissions} / {stressResult.failedMissions}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F9FC] border border-[#E5EAF1]">
                <div className="text-[#64748B]">Cycles Passed</div>
                <div className="text-lg font-bold text-[#2563EB]">
                  {stressResult.repeatabilityCyclesPassed}/10
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#F7F9FC] border border-[#E5EAF1]">
                <div className="text-[#64748B]">Duration / Errors</div>
                <div className="text-lg font-bold text-[#172033]">
                  {stressResult.processingDurationMs}ms / {stressResult.errorCount} err
                </div>
              </div>
            </div>
            <div className="text-xs text-[#172033]">
              Conflicts Detected: <strong>{stressResult.resourceConflicts}</strong> · Deterministic
              Fallbacks: <strong>{stressResult.fallbackActivations}</strong>
            </div>
            <ul className="text-xs text-[#64748B] list-disc list-inside">
              {stressResult.notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </div>
        )}
      </section>
    );
  }

  if (section === "events") {
    const filtered = state.events
      .filter((e) => (eventFilter === "ALL" ? true : e.type === eventFilter))
      .filter(
        (e) =>
          e.message.toLowerCase().includes(eventSearch.toLowerCase()) ||
          e.sourceAgent.toLowerCase().includes(eventSearch.toLowerCase())
      );

    return (
      <section aria-label="Event History" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-[#172033]">
              Central Event Bus History ({filtered.length})
            </h2>
            <p className="text-xs text-[#64748B]">
              Idempotent, deduplicated interdepartmental coordination log
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="evt-search" className="sr-only">
              Search events
            </label>
            <input
              id="evt-search"
              type="text"
              value={eventSearch}
              onChange={(e) => setEventSearch(e.target.value)}
              placeholder="Search events..."
              className="px-3 py-1.5 text-xs bg-[#FFFFFF] border border-[#E5EAF1] rounded-lg text-[#172033]"
            />
            <label htmlFor="evt-filter" className="sr-only">
              Filter event type
            </label>
            <select
              id="evt-filter"
              value={eventFilter}
              onChange={(e) => setEventFilter(e.target.value)}
              className="text-xs bg-[#FFFFFF] border border-[#E5EAF1] rounded-lg px-2.5 py-1.5 text-[#172033]"
            >
              <option value="ALL">ALL EVENTS</option>
              <option value="INCIDENT_DETECTED">INCIDENT_DETECTED</option>
              <option value="DECISION_CREATED">DECISION_CREATED</option>
              <option value="DEPARTMENT_ACTIVATED">DEPARTMENT_ACTIVATED</option>
              <option value="RESOURCE_ASSIGNED">RESOURCE_ASSIGNED</option>
              <option value="RESOURCE_CONFLICT">RESOURCE_CONFLICT</option>
              <option value="GREEN_CORRIDOR_ACTIVATED">GREEN_CORRIDOR_ACTIVATED</option>
              <option value="HOSPITAL_NOTIFIED">HOSPITAL_NOTIFIED</option>
              <option value="AGENT_ARRIVED">AGENT_ARRIVED</option>
              <option value="INCIDENT_RESOLVED">INCIDENT_RESOLVED</option>
            </select>
          </div>
        </div>
        <div className="space-y-2 max-h-[560px] overflow-y-auto">
          {filtered.map((ev) => (
            <div
              key={ev.id}
              className="p-3 rounded-xl border border-[#E5EAF1] bg-[#FFFFFF] shadow-sm text-xs flex flex-wrap items-center justify-between gap-2"
            >
              <div>
                <span className="font-mono font-semibold text-[#2563EB] mr-2">
                  [{ev.type}]
                </span>
                <span className="text-[#172033]">{ev.message}</span>
              </div>
              <span className="text-[11px] font-mono text-[#64748B]">
                {ev.sourceAgent} → {ev.targetAgent} · {ev.incidentId}
              </span>
            </div>
          ))}
        </div>
      </section>
    );
  }

  // Settings
  return (
    <section aria-label="Settings" className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold text-[#172033]">
          System Settings &amp; Operational Boundaries
        </h2>
        <p className="text-xs text-[#64748B]">
          Simulation speed, chaos fault-injection controls, and platform scope disclosures
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="p-5 rounded-xl border border-[#E5EAF1] bg-[#FFFFFF] shadow-sm space-y-4">
          <h3 className="text-sm font-semibold text-[#172033]">
            Simulation &amp; Chaos Fault Injection
          </h3>
          <div>
            <label htmlFor="set-speed" className="block text-xs font-medium text-[#64748B] mb-1">
              Simulation Speed Multiplier
            </label>
            <select
              id="set-speed"
              value={state.simulationSpeed}
              onChange={(e) => onSetSpeed(Number(e.target.value))}
              className="bg-[#F7F9FC] border border-[#E5EAF1] rounded-lg px-3 py-1.5 text-xs text-[#172033]"
            >
              <option value={1}>1x (Nominal)</option>
              <option value={2}>2x (Fast)</option>
              <option value={5}>5x (Rapid Demo)</option>
            </select>
          </div>
          <div className="space-y-2.5 text-xs text-[#172033]">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={state.chaosFlags.forceAiFailure}
                onChange={() => onToggleChaos("forceAiFailure")}
                className="accent-[#2563EB]"
              />
              Force Gemini AI Failure (Test Deterministic Fallback)
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={state.chaosFlags.forceRoutingFailure}
                onChange={() => onToggleChaos("forceRoutingFailure")}
                className="accent-[#2563EB]"
              />
              Force OSRM Routing Failure (Test Direct-Path Fallback)
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={state.chaosFlags.disableHospitals}
                onChange={() => onToggleChaos("disableHospitals")}
                className="accent-[#DC2626]"
              />
              Mark All Simulated Hospitals UNAVAILABLE
            </label>
          </div>
          <button
            type="button"
            onClick={onClearEvaluations}
            className="px-3.5 py-2 rounded-lg bg-[#F7F9FC] hover:bg-[#E5EAF1] border border-[#E5EAF1] text-xs font-medium text-[#172033] transition"
          >
            Clear Persisted Evaluation History
          </button>
        </div>

        <div className="p-5 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] space-y-2.5 text-xs text-[#78350F]">
          <h3 className="text-sm font-semibold text-[#D97706]">
            Operational Boundaries (Simulation Notice)
          </h3>
          <p>
            URSAI is a multi-agent Digital Twin simulation platform. It does NOT dispatch real
            ambulances, control real traffic signals, reserve real hospital beds, or control
            power/water infrastructure.
          </p>
          <p>
            Gemini AI inference runs strictly server-side via <code>/api/ai/analyze</code> using{" "}
            <code>GEMINI_API_KEY</code> when configured, and falls back deterministically when
            unavailable.
          </p>
        </div>
      </div>
    </section>
  );
}
