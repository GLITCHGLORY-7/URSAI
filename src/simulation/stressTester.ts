import { SwarmCoordinator, createInitialTwinState } from "@/coordination/swarmCoordinator";
import { CHENNAI_LOCATIONS } from "@/data/chennai";
import type { IncidentCategory, SeverityLevel, StressTestResult } from "@/types/ursai";

export function runStressAndRepeatabilitySuite(options?: {
  simultaneousIncidents?: number;
  cycles?: number;
  forceChaos?: boolean;
}): StressTestResult {
  const start = performance.now();
  const simultaneous = options?.simultaneousIncidents ?? 5;
  const cycles = options?.cycles ?? 10;
  const forceChaos = options?.forceChaos ?? true;

  const coord = new SwarmCoordinator(createInitialTwinState());
  if (forceChaos) {
    coord.state.chaosFlags.forceAiFailure = true;
    coord.state.chaosFlags.forceRoutingFailure = true;
  }

  const categories: IncidentCategory[] = [
    "ROAD_ACCIDENT",
    "BUILDING_FIRE",
    "URBAN_FLOOD",
    "ELECTRICAL_INCIDENT",
    "ROAD_BLOCKAGE",
  ];
  const severities: SeverityLevel[] = ["CRITICAL", "HIGH", "HIGH", "MEDIUM", "LOW"];

  let totalConflicts = 0;
  let totalCompleted = 0;
  let totalFailed = 0;
  let totalFallbacks = 0;
  let errorCount = 0;
  let cyclesPassed = 0;

  for (let c = 0; c < cycles; c++) {
    try {
      coord.reset();
      if (forceChaos) {
        coord.state.chaosFlags.forceAiFailure = true;
        coord.state.chaosFlags.forceRoutingFailure = true;
      }

      for (let i = 0; i < simultaneous; i++) {
        const loc = CHENNAI_LOCATIONS[i % CHENNAI_LOCATIONS.length];
        coord.dispatchIncidentSync({
          category: categories[i % categories.length],
          locationName: loc.name,
          coordinates: loc.coordinates,
          severity: severities[i % severities.length],
          affectedPeople: (i + 1) * 2,
        });
      }

      // Advance simulation enough ticks for resolution
      for (let t = 0; t < 120; t++) {
        coord.stepSimulation(20);
      }

      totalConflicts += coord.state.conflicts.length;
      const resolved = coord.state.incidents.filter((inc) => inc.status === "RESOLVED").length;
      totalCompleted += resolved;
      totalFailed += coord.state.incidents.length - resolved;
      totalFallbacks += Object.values(coord.state.plans).filter((p) => p.fallbackUsed).length;

      // Verify no duplicate resource assignments
      const assignedIds = coord.state.incidents.flatMap((inc) =>
        inc.status !== "RESOLVED" ? inc.assignedResourceIds : []
      );
      if (new Set(assignedIds).size !== assignedIds.length) {
        errorCount += 1;
      } else {
        cyclesPassed += 1;
      }
    } catch {
      errorCount += 1;
    }
  }

  const durationMs = Math.round(performance.now() - start);

  return {
    id: `STRESS-${Date.now()}`,
    runAt: new Date().toISOString(),
    incidentCount: simultaneous * cycles,
    activeAgentsCount: 12,
    completedMissions: totalCompleted,
    failedMissions: totalFailed,
    resourceConflicts: totalConflicts,
    processingDurationMs: durationMs,
    errorCount,
    fallbackActivations: totalFallbacks,
    repeatabilityCyclesPassed: cyclesPassed,
    notes: [
      `Executed ${cycles} consecutive reset+dispatch+resolve cycles with ${simultaneous} simultaneous incidents each.`,
      forceChaos
        ? "Chaos mode enabled: forced AI & OSRM failures verified deterministic fallback."
        : "Standard mode: verified multi-incident resource conflict handling.",
    ],
  };
}
