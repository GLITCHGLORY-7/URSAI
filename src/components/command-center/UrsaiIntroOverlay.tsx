"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  Play,
  ShieldCheck,
  SkipForward,
  Sparkles,
} from "lucide-react";
import { DEPARTMENT_SVG_ICONS, INCIDENT_ALERT_SVG } from "@/components/map/mapIcons";
import type { DepartmentId } from "@/types/ursai";

interface UrsaiIntroOverlayProps {
  open: boolean;
  onClose: () => void;
}

interface IntroStage {
  id: number;
  badge: string;
  title: string;
  subtitle: string;
  description: string;
  metrics: Array<{ label: string; value: string }>;
}

const STAGES: IntroStage[] = [
  {
    id: 0,
    badge: "01 · THE URBAN CHALLENGE",
    title: "Fragmented Emergency Response Costs Critical Minutes",
    subtitle: "Chennai Urban Operations · 12 Independent City Departments",
    description:
      "When a major accident, building fire, or urban flood strikes, EMS, Police, Fire, Traffic, Hospitals, and Utilities traditionally operate in separate silos—delaying coordination and overloading nearby hospitals.",
    metrics: [
      { label: "Target City", value: "Chennai (13.08°N, 80.27°E)" },
      { label: "Department Groups", value: "12 Specialized Units" },
      { label: "Coordination Gap", value: "Siloed → Unified" },
    ],
  },
  {
    id: 1,
    badge: "02 · INTELLIGENCE & VALIDATION",
    title: "AI-Assisted Decision Engine with Deterministic Safety",
    subtitle: "Gemini Inference + Zod Schema & Capability Validation",
    description:
      "URSAI evaluates incident severity, weather, traffic congestion, and hospital capacity. Every AI recommendation is strictly validated before execution—with automatic deterministic fallback if external services degrade.",
    metrics: [
      { label: "Validation Layer", value: "Zod Schema + Safety Rules" },
      { label: "Fallback Mode", value: "100% Deterministic" },
      { label: "Explainability", value: "Full Decision Trace" },
    ],
  },
  {
    id: 2,
    badge: "03 · SWARM COORDINATOR",
    title: "One Incident → Multiple Agents → One Coordinated Response",
    subtitle: "Dynamic Department Selection & Priority Resource Allocation",
    description:
      "Instead of activating every agency blindly, the central Swarm Coordinator selects only the required departments, resolves fleet conflicts by priority, and synchronizes all agents over an idempotent Event Bus.",
    metrics: [
      { label: "Orchestration", value: "Central Swarm Coordinator" },
      { label: "Conflict Handling", value: "Priority-Aware Preemption" },
      { label: "Communication", value: "Deduplicated Event Bus" },
    ],
  },
  {
    id: 3,
    badge: "04 · DIGITAL TWIN EXECUTION",
    title: "Exact Road Routing, Green Corridors & Hospital Handover",
    subtitle: "Live Chennai Simulation · OSRM + Arterial Road Network",
    description:
      "Dispatched ambulances, police, and fire engines follow real Chennai road geometry. Upon scene arrival, EMS locates the nearest ready hospital, activates a simulated Green Corridor, and completes patient handover.",
    metrics: [
      { label: "Routing Engine", value: "OSRM + Road-Graph Fallback" },
      { label: "Simulated Hospitals", value: "10 Chennai Facilities" },
      { label: "Resilience Lab", value: "What-If & 10-Cycle Stress" },
    ],
  },
];

const SWARM_DEPTS: Array<{ id: DepartmentId; label: string }> = [
  { id: "EMS", label: "EMS" },
  { id: "POLICE", label: "Police" },
  { id: "FIRE_RESCUE", label: "Fire" },
  { id: "TRAFFIC", label: "Traffic" },
  { id: "HOSPITAL", label: "Hospital" },
  { id: "DISASTER_MANAGEMENT", label: "Disaster" },
];

export function UrsaiIntroOverlay({ open, onClose }: UrsaiIntroOverlayProps) {
  const [stageIdx, setStageIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);

  useEffect(() => {
    if (!open || !autoPlay) return;
    const timer = setInterval(() => {
      setStageIdx((prev) => {
        if (prev >= STAGES.length - 1) {
          setAutoPlay(false);
          return prev;
        }
        return prev + 1;
      });
    }, 3600);
    return () => clearInterval(timer);
  }, [open, autoPlay]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const stage = STAGES[stageIdx];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ursai-intro-title"
      className="fixed inset-0 z-[1000] bg-[#172033]/45 backdrop-blur-md flex items-center justify-center p-4"
    >
      <div className="w-full max-w-4xl rounded-2xl border border-[#E5EAF1] bg-[#FFFFFF] shadow-2xl overflow-hidden">
        {/* Top Bar */}
        <div className="px-6 py-4 border-b border-[#E5EAF1] bg-[#F7F9FC] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Image
              src="/ursai-logo.jpg"
              alt="URSAI Logo"
              width={36}
              height={36}
              className="h-9 w-9 rounded-lg object-cover border border-[#E5EAF1] bg-[#FFFFFF]"
            />
            <div>
              <div className="text-sm font-bold text-[#172033] tracking-tight">
                URSAI — Urban Resource Swarm AI
              </div>
              <div className="text-[11px] text-[#64748B]">
                One City. Multiple Departments. Intelligent Coordination.
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-xs font-medium text-[#64748B] hover:text-[#172033] flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-[#E5EAF1]/60 transition"
          >
            Skip Intro <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Main Visual Stage */}
        <div className="p-6 lg:p-8 grid lg:grid-cols-12 gap-6 items-center">
          {/* Left Narrative */}
          <div className="lg:col-span-6 space-y-4">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE]">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              {stage.badge}
            </span>

            <h2
              id="ursai-intro-title"
              className="text-2xl font-bold text-[#172033] leading-snug"
            >
              {stage.title}
            </h2>

            <p className="text-xs font-semibold text-[#0D9488]">{stage.subtitle}</p>

            <p className="text-sm text-[#64748B] leading-relaxed">{stage.description}</p>

            <div className="grid grid-cols-3 gap-2.5 pt-2">
              {stage.metrics.map((m) => (
                <div
                  key={m.label}
                  className="p-2.5 rounded-xl bg-[#F7F9FC] border border-[#E5EAF1]"
                >
                  <div className="text-[10px] text-[#64748B] font-medium">{m.label}</div>
                  <div className="text-xs font-bold text-[#172033] mt-0.5">{m.value}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Animated Operational Diagram */}
          <div className="lg:col-span-6 rounded-2xl border border-[#E5EAF1] bg-[#F7F9FC] p-5 min-h-[270px] flex flex-col justify-between relative overflow-hidden">
            {stageIdx === 0 && (
              <div className="space-y-4 my-auto">
                <div className="flex items-center justify-center">
                  <div className="relative flex items-center gap-3 px-4 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#FECACA] shadow-sm">
                    <span className="h-3 w-3 rounded-full bg-[#DC2626] animate-ping absolute -top-1 -right-1" />
                    <span
                      className="inline-flex"
                      dangerouslySetInnerHTML={{
                        __html: INCIDENT_ALERT_SVG("#DC2626"),
                      }}
                    />
                    <div className="text-xs">
                      <div className="font-bold text-[#DC2626]">MAJOR ROAD ACCIDENT</div>
                      <div className="text-[#64748B]">Chennai Arterial Junction</div>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2.5 pt-2">
                  {SWARM_DEPTS.slice(0, 6).map((d) => (
                    <div
                      key={d.id}
                      className="p-2 rounded-xl bg-[#FFFFFF] border border-dashed border-[#CBD5E1] flex items-center gap-2 opacity-75"
                    >
                      <span
                        className="inline-flex shrink-0"
                        dangerouslySetInnerHTML={{ __html: DEPARTMENT_SVG_ICONS[d.id] }}
                      />
                      <span className="text-[11px] font-medium text-[#64748B]">
                        {d.label} (Siloed)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {stageIdx === 1 && (
              <div className="space-y-3 my-auto">
                {[
                  { step: "1. Incident Telemetry", detail: "Category, Severity, Weather, Traffic", done: true },
                  { step: "2. Gemini AI + Rule Engine", detail: "Recommends EMS, Police, Traffic, Hospital", done: true },
                  { step: "3. Zod & Safety Validation", detail: "Enforces capability & fallback guarantees", done: true },
                  { step: "4. Explainable Plan (P79)", detail: "Ready for Swarm Coordinator dispatch", done: true },
                ].map((row, idx) => (
                  <div
                    key={row.step}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-[#FFFFFF] border border-[#E5EAF1] shadow-xs transition-all"
                    style={{ animationDelay: `${idx * 150}ms` }}
                  >
                    <div className="flex items-center gap-2.5">
                      <ShieldCheck className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                      <div>
                        <div className="text-xs font-semibold text-[#172033]">{row.step}</div>
                        <div className="text-[11px] text-[#64748B]">{row.detail}</div>
                      </div>
                    </div>
                    <CheckCircle2 className="h-4 w-4 text-[#16A34A]" aria-hidden="true" />
                  </div>
                ))}
              </div>
            )}

            {stageIdx === 2 && (
              <div className="my-auto space-y-4">
                <div className="flex justify-center">
                  <div className="px-4 py-2 rounded-full bg-[#2563EB] text-white text-xs font-bold shadow-md flex items-center gap-2">
                    <Cpu className="h-4 w-4" aria-hidden="true" />
                    SWARM COORDINATOR ACTIVE
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  {SWARM_DEPTS.map((d) => (
                    <div
                      key={d.id}
                      className="p-2.5 rounded-xl bg-[#FFFFFF] border border-[#BFDBFE] shadow-xs flex items-center gap-2"
                    >
                      <span
                        className="inline-flex shrink-0"
                        dangerouslySetInnerHTML={{ __html: DEPARTMENT_SVG_ICONS[d.id] }}
                      />
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold text-[#172033] truncate">
                          {d.label}
                        </div>
                        <div className="text-[10px] font-semibold text-[#16A34A]">
                          ACTIVATED
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {stageIdx === 3 && (
              <div className="my-auto space-y-4">
                <div className="p-3 rounded-xl bg-[#FFFFFF] border border-[#E5EAF1] shadow-xs space-y-3">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#64748B]">
                    <span>Ambulance Base</span>
                    <span className="text-[#16A34A]">Green Corridor</span>
                    <span>Nearby Hospital</span>
                  </div>
                  <div className="relative h-2.5 rounded-full bg-[#E5EAF1] overflow-hidden">
                    <div className="h-full w-full bg-gradient-to-r from-[#2563EB] via-[#16A34A] to-[#0D9488] animate-pulse" />
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#172033]">
                      <span
                        dangerouslySetInnerHTML={{ __html: DEPARTMENT_SVG_ICONS.EMS }}
                      />
                      108 ALS
                    </div>
                    <ArrowRight className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#DC2626]">
                      <span
                        dangerouslySetInnerHTML={{
                          __html: INCIDENT_ALERT_SVG("#DC2626"),
                        }}
                      />
                      Scene
                    </div>
                    <ArrowRight className="h-4 w-4 text-[#16A34A]" aria-hidden="true" />
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#16A34A]">
                      <span
                        dangerouslySetInnerHTML={{ __html: DEPARTMENT_SVG_ICONS.HOSPITAL }}
                      />
                      Handover
                    </div>
                  </div>
                </div>
                <div className="text-center text-xs text-[#64748B]">
                  All vehicles follow Chennai OSRM street geometry and release cleanly on completion.
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer Progress & Controls */}
        <div className="px-6 py-4 border-t border-[#E5EAF1] bg-[#F7F9FC] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {STAGES.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Go to intro stage ${idx + 1}`}
                onClick={() => {
                  setAutoPlay(false);
                  setStageIdx(idx);
                }}
                className={`h-2 rounded-full transition-all ${
                  idx === stageIdx
                    ? "w-8 bg-[#2563EB]"
                    : "w-2.5 bg-[#CBD5E1] hover:bg-[#94A3B8]"
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {stageIdx < STAGES.length - 1 ? (
              <button
                type="button"
                onClick={() => {
                  setAutoPlay(false);
                  setStageIdx((i) => Math.min(STAGES.length - 1, i + 1));
                }}
                className="px-4 py-2 rounded-lg bg-[#FFFFFF] border border-[#E5EAF1] hover:bg-[#F1F5F9] text-xs font-semibold text-[#172033] transition"
              >
                Next Step
              </button>
            ) : null}

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              Launch Command Center
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
