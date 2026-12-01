import { haversineMeters } from "@/resources/resourceManager";
import type { Hospital, Incident } from "@/types/ursai";

export interface HospitalSelectionResult {
  hospital: Hospital | null;
  reason: string;
}

/**
 * Selects the best simulated hospital based on readiness, available beds,
 * ICU availability (for HIGH/CRITICAL), capability match, and distance.
 */
export function selectOptimalHospital(
  incident: Incident,
  hospitals: Hospital[]
): HospitalSelectionResult {
  const readyHospitals = hospitals.filter(
    (h) => h.status !== "UNAVAILABLE" && h.availableBeds > 0
  );

  if (readyHospitals.length === 0) {
    return {
      hospital: null,
      reason: "All simulated hospitals are currently UNAVAILABLE or at 0 bed capacity.",
    };
  }

  const needsIcu = incident.severity === "HIGH" || incident.severity === "CRITICAL";
  const needsBurn = incident.category === "BUILDING_FIRE";

  const scored = readyHospitals.map((h) => {
    const distanceKm = haversineMeters(incident.coordinates, h.coordinates) / 1000;
    let score = 100 - distanceKm * 4;

    if (needsIcu) {
      score += h.availableIcuBeds > 0 ? 25 : -40;
    }
    if (needsBurn && h.capabilities.includes("BURN")) {
      score += 20;
    }
    if (h.capabilities.includes("TRAUMA")) {
      score += 10;
    }
    score -= h.currentLoadPct * 0.3;

    return { hospital: h, score, distanceKm };
  });

  scored.sort((a, b) => b.score - a.score);
  const best = scored[0];

  return {
    hospital: best.hospital,
    reason: `Selected ${best.hospital.name} (${best.distanceKm.toFixed(1)} km, ${best.hospital.availableBeds} beds / ${best.hospital.availableIcuBeds} ICU available).`,
  };
}

export function notifyHospitalForIncident(
  hospital: Hospital,
  incidentId: string,
  affectedPeople: number
): void {
  if (!hospital.assignedIncidentIds.includes(incidentId)) {
    hospital.assignedIncidentIds.push(incidentId);
  }
  const bedsNeeded = Math.max(1, Math.min(hospital.availableBeds, Math.ceil(affectedPeople / 2)));
  hospital.availableBeds = Math.max(0, hospital.availableBeds - bedsNeeded);
  hospital.currentLoadPct = Math.min(
    99,
    Math.round(((hospital.totalBeds - hospital.availableBeds) / hospital.totalBeds) * 100)
  );
  hospital.status = "PREPARING";
}

export function releaseHospitalForIncident(
  hospitals: Hospital[],
  incidentId: string
): void {
  for (const h of hospitals) {
    if (h.assignedIncidentIds.includes(incidentId)) {
      h.assignedIncidentIds = h.assignedIncidentIds.filter((id) => id !== incidentId);
      h.availableBeds = Math.min(h.totalBeds, h.availableBeds + 2);
      h.currentLoadPct = Math.round(
        ((h.totalBeds - h.availableBeds) / h.totalBeds) * 100
      );
      if (h.status !== "UNAVAILABLE") {
        h.status = h.assignedIncidentIds.length > 0 ? "RECEIVING" : "READY";
      }
    }
  }
}
