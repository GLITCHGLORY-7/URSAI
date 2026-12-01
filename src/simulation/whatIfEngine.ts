import { SwarmCoordinator, createInitialTwinState } from "@/coordination/swarmCoordinator";
import { CHENNAI_LOCATIONS } from "@/data/chennai";
import type { IncidentCategory, SeverityLevel, WhatIfDelta } from "@/types/ursai";

export type WhatIfPreset =
  | "HOSPITAL_OFFLINE"
  | "AMBULANCE_SHORTAGE"
  | "HEAVY_CONGESTION"
  | "SECOND_INCIDENT"
  | "AI_AND_OSRM_FAILURE"
  | "SEVERE_WEATHER";

export function runWhatIfComparison(
  preset: WhatIfPreset,
  category: IncidentCategory = "ROAD_ACCIDENT",
  severity: SeverityLevel = "HIGH"
): WhatIfDelta {
  const loc = CHENNAI_LOCATIONS[0];

  // 1. Baseline isolated run
  const baselineCoord = new SwarmCoordinator(createInitialTwinState());
  baselineCoord.dispatchIncidentSync({
    category,
    locationName: loc.name,
    coordinates: loc.coordinates,
    severity,
    affectedPeople: 4,
  });
  for (let t = 0; t < 60; t++) {
    baselineCoord.stepSimulation(15);
  }

  const baseVehicles = baselineCoord.state.vehicles;
  const baseMaxEta =
    baseVehicles.length > 0
      ? Math.max(...baseVehicles.map((v) => v.route.durationSeconds))
      : 240;
  const baseResolved = baselineCoord.state.incidents.filter(
    (i) => i.status === "RESOLVED"
  ).length;

  // 2. Alternative isolated run
  const altCoord = new SwarmCoordinator(createInitialTwinState());

  if (preset === "HOSPITAL_OFFLINE") {
    altCoord.state.hospitals[0].status = "UNAVAILABLE";
    altCoord.state.hospitals[1].status = "UNAVAILABLE";
  } else if (preset === "AMBULANCE_SHORTAGE") {
    altCoord.state.resources
      .filter((r) => r.type === "AMBULANCE")
      .slice(0, 2)
      .forEach((r) => {
        r.available = false;
        r.assignedIncidentId = "INC-PREEXISTING";
      });
  } else if (preset === "HEAVY_CONGESTION") {
    altCoord.state.trafficZones.forEach((z) => {
      z.condition = "HEAVY";
      z.congestionMultiplier = 1.85;
    });
  } else if (preset === "AI_AND_OSRM_FAILURE") {
    altCoord.state.chaosFlags.forceAiFailure = true;
    altCoord.state.chaosFlags.forceRoutingFailure = true;
  } else if (preset === "SEVERE_WEATHER") {
    altCoord.state.weather = "CYCLONE_ALERT";
  }

  altCoord.dispatchIncidentSync({
    category,
    locationName: loc.name,
    coordinates: loc.coordinates,
    severity,
    affectedPeople: 4,
  });

  if (preset === "SECOND_INCIDENT") {
    const loc2 = CHENNAI_LOCATIONS[1];
    altCoord.dispatchIncidentSync({
      category: "BUILDING_FIRE",
      locationName: loc2.name,
      coordinates: loc2.coordinates,
      severity: "CRITICAL",
      affectedPeople: 10,
    });
  }

  for (let t = 0; t < 60; t++) {
    altCoord.stepSimulation(15);
  }

  const altVehicles = altCoord.state.vehicles;
  const altMaxEta =
    altVehicles.length > 0
      ? Math.max(...altVehicles.map((v) => v.route.durationSeconds))
      : baseMaxEta + (preset === "HEAVY_CONGESTION" ? 180 : 60);
  const altResolved = altCoord.state.incidents.filter(
    (i) => i.status === "RESOLVED"
  ).length;

  const baseSuccess = Math.round(
    (baseResolved / Math.max(1, baselineCoord.state.incidents.length)) * 100
  );
  const altSuccess = Math.round(
    (altResolved / Math.max(1, altCoord.state.incidents.length)) * 100
  );

  const bottlenecksDetected: string[] = [];
  if (altCoord.state.conflicts.length > 0) {
    bottlenecksDetected.push(
      `${altCoord.state.conflicts.length} resource conflict(s) triggered`
    );
  }
  if (preset === "HOSPITAL_OFFLINE") {
    bottlenecksDetected.push("Primary central hospitals offline; longer patient transfer.");
  }
  if (preset === "AI_AND_OSRM_FAILURE") {
    bottlenecksDetected.push("AI & OSRM degraded; deterministic + direct-path fallback active.");
  }
  if (bottlenecksDetected.length === 0) {
    bottlenecksDetected.push("System absorbed perturbation within nominal bounds.");
  }

  return {
    scenarioName: preset.replace(/_/g, " "),
    baselineResponseSeconds: baseMaxEta,
    alternativeResponseSeconds: altMaxEta,
    responseDeltaSeconds: altMaxEta - baseMaxEta,
    baselineConflicts: baselineCoord.state.conflicts.length,
    alternativeConflicts: altCoord.state.conflicts.length,
    baselineSuccessRate: baseSuccess,
    alternativeSuccessRate: altSuccess,
    bottlenecksDetected,
    summary: `Comparing ${preset.replace(/_/g, " ")} against baseline for ${category.replace(
      /_/g,
      " "
    )} (${severity}) in isolated Digital Twin state.`,
  };
}
