"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bot,
  Flame,
  FlaskConical,
  Globe,
  History,
  LayoutDashboard,
  Menu,
  Pause,
  Play,
  RotateCcw,
  Settings,
  ShieldAlert,
  TrendingUp,
  Truck,
  Waves,
  X,
  Zap,
} from "lucide-react";
import { UrsaiIntroOverlay } from "@/components/command-center/UrsaiIntroOverlay";
import { SecondaryViews } from "@/components/views/SecondaryViews";
import { ALL_DEPARTMENT_IDS } from "@/departments/registry";
import { useUrsaiSimulation } from "@/hooks/useUrsaiSimulation";
import { summarizeLearningEvaluations } from "@/learning/learningEngine";
import type { NavSection } from "@/types/ursai";

const ChennaiMap = dynamic(() => import("@/components/map/ChennaiMap"), {
  ssr: false,
  loading: () => (
    <div className="h-full min-h-[360px] flex items-center justify-center bg-[#FFFFFF] border border-[#E5EAF1] rounded-xl text-xs text-[#64748B]">
      Loading Chennai Digital Twin Map...
    </div>
  ),
});

const NAV_ITEMS: Array<{ id: NavSection; label: string; icon: typeof LayoutDashboard }> = [
  { id: "command-center", label: "Command Center", icon: LayoutDashboard },
  { id: "incidents", label: "Incidents", icon: AlertTriangle },
  { id: "agents", label: "Department Agents", icon: Bot },
  { id: "resources", label: "Resource Management", icon: Truck },
  { id: "digital-twin", label: "Digital Twin", icon: Globe },
  { id: "simulator", label: "Scenario Simulator", icon: Zap },
  { id: "predictions", label: "Predictions", icon: TrendingUp },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "what-if", label: "What-If Laboratory", icon: FlaskConical },
  { id: "stress-test", label: "Stress Testing", icon: ShieldAlert },
  { id: "events", label: "Event History", icon: History },
  { id: "settings", label: "Settings", icon: Settings },
];

export default function UrsaiCommandCenter() {
  const {
    state,
    selectedIncidentId,
    setSelectedIncidentId,
    isDispatching,
    dispatchIncident,
    launchDemoScenario,
    resolveIncident,
    togglePause,
    setSpeed,
    setWeather,
    toggleChaosFlag,
    resetSimulation,
    clearPersistedEvaluations,
  } = useUrsaiSimulation();

  const [activeSection, setActiveSection] = useState<NavSection>("command-center");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [introOpen, setIntroOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const params = new URLSearchParams(window.location.search);
        const viewParam = params.get("view") as NavSection | null;
        if (viewParam && NAV_ITEMS.some((item) => item.id === viewParam)) {
          setActiveSection(viewParam);
        }
        const introParam = params.get("intro");
        if (introParam === "1") {
          setIntroOpen(true);
        } else if (introParam !== "0" && !sessionStorage.getItem("ursai_intro_seen")) {
          setIntroOpen(true);
        }
      } catch {
        // Ignore storage errors
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const handleCloseIntro = () => {
    setIntroOpen(false);
    try {
      sessionStorage.setItem("ursai_intro_seen", "1");
    } catch {
      // Ignore storage errors
    }
  };

  const activeIncidents = state.incidents.filter((i) => i.status !== "RESOLVED");
  const activeAgentsCount = ALL_DEPARTMENT_IDS.filter(
    (d) => state.agents[d].status !== "AVAILABLE"
  ).length;
  const availableResourcesCount = state.resources.filter((r) => r.available).length;
  const learningSummary = summarizeLearningEvaluations(state.evaluations);

  const selectedIncident =
    state.incidents.find((i) => i.id === selectedIncidentId) ?? state.incidents[0] ?? null;
  const selectedPlan = selectedIncident ? state.plans[selectedIncident.id] : null;

  const sevCounts = {
    CRITICAL: state.incidents.filter((i) => i.severity === "CRITICAL").length,
    HIGH: state.incidents.filter((i) => i.severity === "HIGH").length,
    MEDIUM: state.incidents.filter((i) => i.severity === "MEDIUM").length,
    LOW: state.incidents.filter((i) => i.severity === "LOW").length,
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9FC] text-[#172033]">
      {/* Compact Top Navigation Bar */}
      <header
        role="banner"
        className="sticky top-0 z-30 border-b border-[#E5EAF1] bg-[#FFFFFF]/95 backdrop-blur-sm px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-xs"
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileNavOpen((v) => !v)}
            aria-label={mobileNavOpen ? "Close navigation menu" : "Open navigation menu"}
            className="lg:hidden p-1.5 rounded-lg border border-[#E5EAF1] text-[#172033] hover:bg-[#F7F9FC]"
          >
            {mobileNavOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
          <Image
            src="/ursai-logo.jpg"
            alt="URSAI Logo"
            width={36}
            height={36}
            className="h-9 w-9 rounded-xl object-cover border border-[#E5EAF1] bg-[#FFFFFF]"
          />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold tracking-tight text-[#172033]">URSAI</h1>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE]">
                SIMULATION
              </span>
            </div>
            <p className="text-[11px] text-[#64748B]">
              Urban Resource Swarm AI · Chennai Digital Twin
            </p>
          </div>
        </div>

        {/* Status Pills */}
        <div className="hidden md:flex flex-wrap items-center gap-2 text-xs">
          <span
            className={`px-2.5 py-1 rounded-full font-medium border ${
              state.aiStatus === "READY"
                ? "bg-[#DCFCE7] border-[#BBF7D0] text-[#16A34A]"
                : "bg-[#FEF3C7] border-[#FDE68A] text-[#D97706]"
            }`}
          >
            AI: {state.aiStatus}
          </span>
          <span
            className={`px-2.5 py-1 rounded-full font-medium border ${
              state.routingStatus === "OSRM_ONLINE"
                ? "bg-[#EFF6FF] border-[#BFDBFE] text-[#2563EB]"
                : "bg-[#FEF3C7] border-[#FDE68A] text-[#D97706]"
            }`}
          >
            Routing: {state.routingStatus === "OSRM_ONLINE" ? "OSRM" : "FALLBACK"}
          </span>
          <span className="px-2.5 py-1 rounded-full bg-[#F7F9FC] border border-[#E5EAF1] font-mono text-[#172033]">
            T+{state.simulationTick}
          </span>
        </div>

        {/* Operator Action Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIntroOpen(true)}
            className="px-2.5 py-1.5 rounded-lg bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#2563EB] border border-[#BFDBFE] text-xs font-semibold transition"
          >
            Intro
          </button>
          <button
            type="button"
            disabled={isDispatching}
            onClick={() => launchDemoScenario("ROAD_ACCIDENT")}
            className="px-3 py-1.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 shadow-xs transition"
          >
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            Simulate Accident
          </button>
          <button
            type="button"
            disabled={isDispatching}
            onClick={() => launchDemoScenario("BUILDING_FIRE")}
            className="px-2.5 py-1.5 rounded-lg bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-semibold flex items-center gap-1 disabled:opacity-50 transition"
          >
            <Flame className="h-3.5 w-3.5" aria-hidden="true" />
            Fire
          </button>
          <button
            type="button"
            disabled={isDispatching}
            onClick={() => launchDemoScenario("URBAN_FLOOD")}
            className="px-2.5 py-1.5 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold flex items-center gap-1 disabled:opacity-50 transition"
          >
            <Waves className="h-3.5 w-3.5" aria-hidden="true" />
            Flood
          </button>
          <button
            type="button"
            disabled={isDispatching}
            onClick={() => launchDemoScenario("MULTI_INCIDENT")}
            className="px-2.5 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold disabled:opacity-50 transition"
          >
            Multi-Incident
          </button>
          <button
            type="button"
            onClick={togglePause}
            aria-label={state.simulationPaused ? "Resume simulation" : "Pause simulation"}
            className="p-1.5 rounded-lg bg-[#FFFFFF] hover:bg-[#F7F9FC] text-[#172033] border border-[#E5EAF1] transition"
          >
            {state.simulationPaused ? (
              <Play className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Pause className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={resetSimulation}
            aria-label="Reset simulation"
            className="p-1.5 rounded-lg bg-[#FFFFFF] hover:bg-[#F7F9FC] text-[#172033] border border-[#E5EAF1] transition"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Left Navigation Sidebar */}
        <nav
          role="navigation"
          aria-label="URSAI Operational Sections"
          className={`${
            mobileNavOpen ? "flex" : "hidden"
          } lg:flex lg:w-60 shrink-0 flex-col border-b lg:border-b-0 lg:border-r border-[#E5EAF1] bg-[#FFFFFF] p-3 gap-1`}
        >
          <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
            Operations &amp; Twin
          </div>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveSection(item.id);
                  setMobileNavOpen(false);
                }}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition ${
                  active
                    ? "bg-[#EFF6FF] text-[#2563EB] font-semibold border border-[#BFDBFE]"
                    : "text-[#64748B] hover:text-[#172033] hover:bg-[#F7F9FC]"
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? "text-[#2563EB]" : "text-[#64748B]"
                  }`}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Main Content Workspace */}
        <main role="main" className="flex-1 p-4 lg:p-6 overflow-y-auto space-y-5">
          {activeSection === "command-center" ? (
            <>
              {/* Top KPI Summary Strip */}
              <section
                aria-label="System Operational Metrics"
                className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3"
              >
                <div className="p-3.5 rounded-xl border border-[#E5EAF1] bg-[#FFFFFF] shadow-sm">
                  <div className="text-[11px] font-medium text-[#64748B]">
                    Active Incidents
                  </div>
                  <div className="text-2xl font-bold text-[#172033] mt-0.5">
                    {activeIncidents.length}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl border border-[#E5EAF1] bg-[#FFFFFF] shadow-sm">
                  <div className="text-[11px] font-medium text-[#64748B]">
                    System Status
                  </div>
                  <div className="text-sm font-bold text-[#16A34A] mt-2">
                    {state.simulationPaused ? "PAUSED" : "OPERATIONAL"}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl border border-[#E5EAF1] bg-[#FFFFFF] shadow-sm">
                  <div className="text-[11px] font-medium text-[#64748B]">
                    Active Agents
                  </div>
                  <div className="text-2xl font-bold text-[#2563EB] mt-0.5">
                    {activeAgentsCount}/12
                  </div>
                </div>
                <div className="p-3.5 rounded-xl border border-[#E5EAF1] bg-[#FFFFFF] shadow-sm">
                  <div className="text-[11px] font-medium text-[#64748B]">
                    Available Resources
                  </div>
                  <div className="text-2xl font-bold text-[#0D9488] mt-0.5">
                    {availableResourcesCount}/{state.resources.length}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl border border-[#E5EAF1] bg-[#FFFFFF] shadow-sm">
                  <div className="text-[11px] font-medium text-[#64748B]">
                    Avg Response (Sim)
                  </div>
                  <div className="text-2xl font-bold text-[#172033] mt-0.5">
                    {learningSummary.avgResponseSeconds}s
                  </div>
                </div>
                <div className="p-3.5 rounded-xl border border-[#E5EAF1] bg-[#FFFFFF] shadow-sm">
                  <div className="text-[11px] font-medium text-[#64748B]">
                    Severity Mix
                  </div>
                  <div className="flex items-center gap-1.5 mt-2 text-[11px] font-semibold">
                    <span className="text-[#DC2626]">C:{sevCounts.CRITICAL}</span>
                    <span className="text-[#D97706]">H:{sevCounts.HIGH}</span>
                    <span className="text-[#2563EB]">M:{sevCounts.MEDIUM}</span>
                    <span className="text-[#0D9488]">L:{sevCounts.LOW}</span>
                  </div>
                </div>
              </section>

              {/* Main 3-Column Command Grid */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
                {/* Left Column: Active Incidents & Explainable Decision */}
                <section
                  aria-label="Incident Overview and Explainable Decision"
                  className="xl:col-span-3 flex flex-col gap-4"
                >
                  <div className="p-4 rounded-xl border border-[#E5EAF1] bg-[#FFFFFF] shadow-sm space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                        Incidents ({state.incidents.length})
                      </h2>
                      <span className="text-[11px] font-medium text-[#2563EB]">
                        {activeIncidents.length} active
                      </span>
                    </div>
                    {state.incidents.length === 0 ? (
                      <p className="text-xs text-[#64748B] py-5 text-center">
                        Click &ldquo;Simulate Accident&rdquo; above to start a coordinated Chennai response.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                        {state.incidents.map((inc) => (
                          <button
                            key={inc.id}
                            type="button"
                            onClick={() => setSelectedIncidentId(inc.id)}
                            className={`w-full text-left p-2.5 rounded-lg border text-xs transition ${
                              selectedIncident?.id === inc.id
                                ? "bg-[#EFF6FF] border-[#2563EB]"
                                : "bg-[#F7F9FC] border-[#E5EAF1] hover:border-[#60A5FA]"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-mono font-semibold text-[#2563EB]">
                                {inc.id}
                              </span>
                              <span
                                className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                                  inc.status === "RESOLVED"
                                    ? "bg-[#DCFCE7] text-[#16A34A]"
                                    : inc.severity === "CRITICAL"
                                    ? "bg-[#FEE2E2] text-[#DC2626]"
                                    : "bg-[#FEF3C7] text-[#D97706]"
                                }`}
                              >
                                {inc.severity} · {inc.status}
                              </span>
                            </div>
                            <div className="font-semibold text-[#172033] truncate mt-1">
                              {inc.locationName}
                            </div>
                            <div className="text-[11px] text-[#64748B] truncate">
                              {inc.category.replace(/_/g, " ")}
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Explainable Decision Summary */}
                  <div className="p-4 rounded-xl border border-[#E5EAF1] bg-[#FFFFFF] shadow-sm space-y-2.5">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                      Explainable Decision Summary
                    </h2>
                    {selectedPlan ? (
                      <div className="space-y-2 text-xs">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-[#64748B]">Mode:</span>
                          <span className="font-semibold text-[#172033]">
                            {selectedPlan.aiAssisted
                              ? `Gemini (${selectedPlan.aiModel ?? "AI"}) + Validated`
                              : "Deterministic Fallback"}
                          </span>
                        </div>
                        <p className="text-[#172033] leading-relaxed">
                          {selectedPlan.explanation}
                        </p>
                        <div className="text-[11px] text-[#16A34A] font-medium">
                          <strong>Selected:</strong> {selectedPlan.requiredDepartments.join(", ")}
                        </div>
                        <div className="text-[11px] text-[#64748B]">
                          <strong>Not Activated:</strong>{" "}
                          {selectedPlan.departmentsNotRequired.join(", ")}
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-[#64748B]">
                        Select or simulate an incident to inspect Swarm Coordinator reasoning.
                      </p>
                    )}
                  </div>
                </section>

                {/* Center: Chennai Light-Mode Digital Twin Map */}
                <section
                  aria-label="Chennai Digital Twin Map"
                  className="xl:col-span-6 h-[440px] xl:h-[520px]"
                >
                  <ChennaiMap
                    state={state}
                    selectedIncidentId={selectedIncident?.id ?? null}
                    onSelectIncident={setSelectedIncidentId}
                  />
                </section>

                {/* Right Column: Department Activity & Hospital Readiness */}
                <section
                  aria-label="Department Activity and Hospital Readiness"
                  className="xl:col-span-3 flex flex-col gap-4"
                >
                  <div className="p-4 rounded-xl border border-[#E5EAF1] bg-[#FFFFFF] shadow-sm space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                        Department Activity
                      </h2>
                      <span className="text-[11px] text-[#64748B]">
                        {activeAgentsCount} active
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
                      {ALL_DEPARTMENT_IDS.map((deptId) => {
                        const agent = state.agents[deptId];
                        const active = agent.status !== "AVAILABLE";
                        return (
                          <div
                            key={deptId}
                            className={`p-2 rounded-lg border text-[11px] transition ${
                              active
                                ? "bg-[#EFF6FF] border-[#BFDBFE] text-[#172033]"
                                : "bg-[#F7F9FC] border-[#E5EAF1] text-[#64748B]"
                            }`}
                          >
                            <div className="font-semibold truncate">{deptId}</div>
                            <div
                              className={`text-[10px] font-medium truncate ${
                                active ? "text-[#2563EB]" : "text-[#64748B]"
                              }`}
                            >
                              {agent.status}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="p-4 rounded-xl border border-[#E5EAF1] bg-[#FFFFFF] shadow-sm space-y-3">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-[#0D9488]">
                      Hospital Readiness (Simulated)
                    </h2>
                    <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                      {state.hospitals.map((h) => (
                        <div
                          key={h.id}
                          className="p-2.5 rounded-lg bg-[#F7F9FC] border border-[#E5EAF1] text-[11px] flex items-center justify-between gap-2"
                        >
                          <div className="truncate">
                            <div className="font-semibold text-[#172033] truncate">
                              {h.name.replace(" (Simulated)", "")}
                            </div>
                            <div className="text-[#64748B]">
                              Beds: {h.availableBeds}/{h.totalBeds} · ICU: {h.availableIcuBeds}
                            </div>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${
                              h.status === "UNAVAILABLE"
                                ? "bg-[#FEE2E2] text-[#DC2626]"
                                : h.status === "PREPARING"
                                ? "bg-[#FEF3C7] text-[#D97706]"
                                : "bg-[#DCFCE7] text-[#16A34A]"
                            }`}
                          >
                            {h.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              </div>

              {/* Bottom Panel: Live Swarm Event Timeline */}
              <section
                aria-label="Live Event Bus Timeline"
                className="p-4 rounded-xl border border-[#E5EAF1] bg-[#FFFFFF] shadow-sm space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-[#172033] flex items-center gap-1.5">
                    <Activity className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                    Live Swarm Event Timeline ({state.events.length})
                  </h2>
                  <span className="text-[11px] text-[#64748B]">
                    Deduplicated event-driven coordination log
                  </span>
                </div>
                <div className="space-y-1.5 max-h-44 overflow-y-auto">
                  {state.events.length === 0 ? (
                    <div className="text-xs text-[#64748B] py-3">
                      Awaiting simulation events...
                    </div>
                  ) : (
                    state.events.slice(0, 25).map((ev) => (
                      <div
                        key={ev.id}
                        className="text-xs flex flex-wrap items-center justify-between gap-2 py-1.5 border-b border-[#E5EAF1] last:border-0"
                      >
                        <div>
                          <span className="font-mono text-[11px] font-semibold text-[#2563EB] mr-2">
                            [{ev.type}]
                          </span>
                          <span className="text-[#172033]">{ev.message}</span>
                        </div>
                        <span className="text-[11px] font-mono text-[#64748B]">
                          {ev.sourceAgent} → {ev.targetAgent}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </>
          ) : (
            <SecondaryViews
              section={activeSection}
              state={state}
              isDispatching={isDispatching}
              onDispatchIncident={dispatchIncident}
              onResolveIncident={resolveIncident}
              onSetWeather={setWeather}
              onSetSpeed={setSpeed}
              onToggleChaos={toggleChaosFlag}
              onClearEvaluations={clearPersistedEvaluations}
            />
          )}
        </main>
      </div>
      <UrsaiIntroOverlay open={introOpen} onClose={handleCloseIntro} />
    </div>
  );
}
