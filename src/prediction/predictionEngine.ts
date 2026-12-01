import type {
  DigitalTwinState,
  PredictionItem,
  PredictionReport,
  SeverityLevel,
} from "@/types/ursai";

export function generatePredictionReport(state: DigitalTwinState): PredictionReport {
  const now = new Date().toISOString();
  const activeIncidents = state.incidents.filter((i) => i.status !== "RESOLVED");
  const busyResources = state.resources.filter((r) => !r.available).length;
  const totalResources = state.resources.length || 1;
  const resourceUtilPct = Math.round((busyResources / totalResources) * 100);

  const avgHospitalLoad = Math.round(
    state.hospitals.reduce((acc, h) => acc + h.currentLoadPct, 0) /
      Math.max(1, state.hospitals.length)
  );

  const heavyZones = state.trafficZones.filter(
    (z) => z.condition === "HEAVY" || z.condition === "BLOCKED"
  ).length;
  const trafficPressure = Math.min(
    100,
    Math.round((heavyZones / Math.max(1, state.trafficZones.length)) * 75 + activeIncidents.length * 10)
  );

  const weatherMultiplier =
    state.weather === "CYCLONE_ALERT"
      ? 30
      : state.weather === "HEAVY_RAIN"
      ? 18
      : 0;

  const emsDemandScore = Math.min(
    100,
    Math.round(resourceUtilPct * 0.7 + activeIncidents.length * 14 + weatherMultiplier * 0.5)
  );

  const items: PredictionItem[] = [
    {
      metric: "Emergency Resource Demand",
      predictedOutcome:
        emsDemandScore >= 75
          ? "High unit contention expected; reserve staging recommended."
          : emsDemandScore >= 40
          ? "Moderate fleet utilization; nominal response capacity."
          : "Low demand; ample fleet reserves available.",
      pressureScore: emsDemandScore,
      confidence: activeIncidents.length > 0 ? "HIGH" : "MEDIUM",
      method: "SIMULATED_LOAD_MODEL",
      inputsUsed: [
        `Active incidents: ${activeIncidents.length}`,
        `Fleet utilization: ${resourceUtilPct}%`,
        `Weather: ${state.weather}`,
      ],
      timestamp: now,
    },
    {
      metric: "Hospital Capacity Pressure",
      predictedOutcome:
        avgHospitalLoad >= 85
          ? "Critical bed saturation risk across Chennai trauma centers."
          : avgHospitalLoad >= 70
          ? "Elevated occupancy; prioritize multi-hospital load balancing."
          : "Adequate simulated bed & ICU headroom.",
      pressureScore: avgHospitalLoad,
      confidence: "MEDIUM",
      method: "SIMULATED_LOAD_MODEL",
      inputsUsed: [
        `Simulated hospitals: ${state.hospitals.length}`,
        `Mean occupancy: ${avgHospitalLoad}%`,
      ],
      timestamp: now,
    },
    {
      metric: "Traffic Corridor Pressure",
      predictedOutcome:
        trafficPressure >= 65
          ? "Severe corridor delays; Green Corridor activation advised."
          : "Manageable arterial flow with localized slowdowns.",
      pressureScore: trafficPressure,
      confidence: "MEDIUM",
      method: "RULE_BASED_ESTIMATE",
      inputsUsed: [
        `Heavy/Blocked zones: ${heavyZones}`,
        `Active incidents: ${activeIncidents.length}`,
      ],
      timestamp: now,
    },
    {
      metric: "Infrastructure & Weather Risk",
      predictedOutcome:
        weatherMultiplier > 0
          ? `Elevated power/drainage risk due to ${state.weather}.`
          : "Nominal simulated grid and drainage stability.",
      pressureScore: Math.min(100, 20 + weatherMultiplier + activeIncidents.length * 6),
      confidence: "LOW",
      method: "RULE_BASED_ESTIMATE",
      inputsUsed: [`Weather: ${state.weather}`, `Nodes monitored: ${state.infrastructure.length}`],
      timestamp: now,
    },
  ];

  const maxScore = Math.max(...items.map((i) => i.pressureScore));
  const overallBottleneckRisk: SeverityLevel =
    maxScore >= 85
      ? "CRITICAL"
      : maxScore >= 65
      ? "HIGH"
      : maxScore >= 40
      ? "MEDIUM"
      : "LOW";

  return {
    generatedAt: now,
    items,
    overallBottleneckRisk,
    disclaimer:
      "Estimates use deterministic rule-based & simulated-load models on current Digital Twin state — not real-world predictive telemetry.",
  };
}
