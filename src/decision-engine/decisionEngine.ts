import { z } from "zod";
import { ALL_DEPARTMENT_IDS } from "@/departments/registry";
import type {
  AgentTask,
  DecisionPlan,
  DepartmentId,
  Incident,
  Resource,
  SeverityLevel,
  TrafficCondition,
  WeatherCondition,
} from "@/types/ursai";

const DepartmentIdEnum = z.enum([
  "EMS",
  "POLICE",
  "FIRE_RESCUE",
  "TRAFFIC",
  "HOSPITAL",
  "DISASTER_MANAGEMENT",
  "PUBLIC_WORKS",
  "ELECTRICITY",
  "WATER_SEWERAGE",
  "WEATHER_ENV",
  "EMERGENCY_COMMS",
  "CITY_ADMIN",
]);

export const GeminiRecommendationSchema = z.object({
  recommendedSeverity: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).optional(),
  recommendedDepartments: z.array(DepartmentIdEnum).min(1).max(12),
  optionalDepartments: z.array(DepartmentIdEnum).optional(),
  riskSummary: z.string().min(5).max(500),
  explanation: z.string().min(10).max(800),
  priorityBoost: z.number().min(-15).max(25).optional(),
});

export type GeminiRecommendation = z.infer<typeof GeminiRecommendationSchema>;

export const DecisionPlanSchema = z.object({
  incidentId: z.string(),
  severity: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
  priority: z.number().min(1).max(100),
  requiredDepartments: z.array(DepartmentIdEnum).min(1),
  optionalDepartments: z.array(DepartmentIdEnum),
  departmentsNotRequired: z.array(DepartmentIdEnum),
  tasks: z.array(
    z.object({
      id: z.string(),
      departmentId: DepartmentIdEnum,
      description: z.string(),
      dependsOn: z.array(DepartmentIdEnum),
      status: z.enum(["PENDING", "ACTIVE", "COMPLETED", "BLOCKED"]),
    })
  ),
  dependencies: z.array(
    z.object({
      from: DepartmentIdEnum,
      to: DepartmentIdEnum,
      reason: z.string(),
    })
  ),
  explanation: z.string(),
  aiAssisted: z.boolean(),
  fallbackUsed: z.boolean(),
  aiModel: z.string().optional(),
  constraintsApplied: z.array(z.string()),
  timestamp: z.string(),
});

const SEVERITY_BASE_PRIORITY: Record<SeverityLevel, number> = {
  LOW: 25,
  MEDIUM: 50,
  HIGH: 78,
  CRITICAL: 95,
};

interface RuleEvaluationInput {
  incident: Incident;
  weather: WeatherCondition;
  trafficCondition: TrafficCondition;
  activeIncidentsCount: number;
  resources: Resource[];
  aiRecommendation?: GeminiRecommendation | null;
  aiModel?: string;
  aiFallbackUsed: boolean;
}

export function evaluateDecisionPlan(input: RuleEvaluationInput): DecisionPlan {
  const {
    incident,
    weather,
    trafficCondition,
    activeIncidentsCount,
    resources,
    aiRecommendation,
    aiModel,
    aiFallbackUsed,
  } = input;

  const required = new Set<DepartmentId>(["EMERGENCY_COMMS"]);
  const optional = new Set<DepartmentId>();
  const dependencies: DecisionPlan["dependencies"] = [];
  const constraintsApplied: string[] = [];

  // Deterministic category-based department activation
  switch (incident.category) {
    case "ROAD_ACCIDENT": {
      required.add("EMS");
      required.add("POLICE");
      required.add("TRAFFIC");
      required.add("HOSPITAL");
      if (incident.severity === "HIGH" || incident.severity === "CRITICAL") {
        required.add("FIRE_RESCUE");
        optional.add("PUBLIC_WORKS");
      } else {
        optional.add("FIRE_RESCUE");
      }
      dependencies.push({
        from: "TRAFFIC",
        to: "EMS",
        reason: "Traffic establishes simulated Green Corridor to accelerate EMS transit.",
      });
      dependencies.push({
        from: "EMS",
        to: "HOSPITAL",
        reason: "Hospital prepares trauma bay based on EMS triage report.",
      });
      break;
    }

    case "BUILDING_FIRE": {
      required.add("FIRE_RESCUE");
      required.add("EMS");
      required.add("POLICE");
      required.add("HOSPITAL");
      required.add("TRAFFIC");
      if (incident.severity === "HIGH" || incident.severity === "CRITICAL") {
        required.add("ELECTRICITY");
      } else {
        optional.add("ELECTRICITY");
      }
      dependencies.push({
        from: "ELECTRICITY",
        to: "FIRE_RESCUE",
        reason: "Electricity isolates local feeder before structural interior entry.",
      });
      dependencies.push({
        from: "POLICE",
        to: "FIRE_RESCUE",
        reason: "Police secures perimeter for fire tender staging.",
      });
      break;
    }

    case "URBAN_FLOOD": {
      required.add("DISASTER_MANAGEMENT");
      required.add("WATER_SEWERAGE");
      required.add("PUBLIC_WORKS");
      required.add("WEATHER_ENV");
      required.add("TRAFFIC");
      required.add("POLICE");
      if (incident.affectedPeople > 0 || incident.severity !== "LOW") {
        required.add("EMS");
        optional.add("HOSPITAL");
      }
      optional.add("ELECTRICITY");
      dependencies.push({
        from: "WEATHER_ENV",
        to: "DISASTER_MANAGEMENT",
        reason: "Weather rainfall advisory informs flood zone escalation.",
      });
      dependencies.push({
        from: "WATER_SEWERAGE",
        to: "PUBLIC_WORKS",
        reason: "Dewatering pumps operate before road clearance.",
      });
      break;
    }

    case "ROAD_BLOCKAGE": {
      required.add("TRAFFIC");
      required.add("PUBLIC_WORKS");
      required.add("POLICE");
      dependencies.push({
        from: "TRAFFIC",
        to: "PUBLIC_WORKS",
        reason: "Traffic diverts vehicles so Public Works can clear blockage.",
      });
      break;
    }

    case "ELECTRICAL_INCIDENT": {
      required.add("ELECTRICITY");
      required.add("POLICE");
      required.add("FIRE_RESCUE");
      optional.add("TRAFFIC");
      dependencies.push({
        from: "ELECTRICITY",
        to: "FIRE_RESCUE",
        reason: "Grid isolation required before close-range hazard response.",
      });
      break;
    }

    case "WATER_FAILURE": {
      required.add("WATER_SEWERAGE");
      required.add("PUBLIC_WORKS");
      optional.add("TRAFFIC");
      break;
    }

    case "HAZARDOUS_ENV": {
      required.add("FIRE_RESCUE");
      required.add("WEATHER_ENV");
      required.add("POLICE");
      required.add("EMS");
      required.add("HOSPITAL");
      required.add("DISASTER_MANAGEMENT");
      break;
    }

    case "MAJOR_DISASTER": {
      required.add("DISASTER_MANAGEMENT");
      required.add("CITY_ADMIN");
      required.add("EMS");
      required.add("POLICE");
      required.add("FIRE_RESCUE");
      required.add("TRAFFIC");
      required.add("HOSPITAL");
      required.add("PUBLIC_WORKS");
      required.add("WEATHER_ENV");
      break;
    }
  }

  // Environmental & Multi-incident escalation rules
  if (weather === "HEAVY_RAIN" || weather === "CYCLONE_ALERT") {
    required.add("WEATHER_ENV");
    constraintsApplied.push(`Weather constraint (${weather}) activated Weather & Environment advisory.`);
  }

  if (trafficCondition === "HEAVY" || trafficCondition === "BLOCKED") {
    required.add("TRAFFIC");
    constraintsApplied.push(`Traffic constraint (${trafficCondition}) prioritized corridor routing.`);
  }

  if (activeIncidentsCount >= 3 || incident.severity === "CRITICAL") {
    required.add("CITY_ADMIN");
    required.add("DISASTER_MANAGEMENT");
    constraintsApplied.push(
      activeIncidentsCount >= 3
        ? `Multi-incident load (${activeIncidentsCount} active) triggered City Admin & Disaster Mgmt oversight.`
        : "CRITICAL severity triggered City Admin command oversight."
    );
  }

  // Merge validated AI recommendations safely (never remove deterministic safety-critical depts)
  let aiAssisted = false;
  if (aiRecommendation) {
    aiAssisted = true;
    for (const dept of aiRecommendation.recommendedDepartments) {
      if (!required.has(dept)) {
        optional.add(dept);
      }
    }
    constraintsApplied.push("Gemini AI recommendation validated against capability & safety schema.");
  } else if (aiFallbackUsed) {
    constraintsApplied.push("AI unavailable: deterministic Decision Engine fallback active.");
  }

  // Check resource availability constraint
  const availableAmbs = resources.filter((r) => r.type === "AMBULANCE" && r.available).length;
  if (required.has("EMS") && availableAmbs === 0) {
    constraintsApplied.push("Resource constraint: 0 ambulances immediately available (conflict/queue expected).");
  }

  const requiredDepartments = Array.from(required);
  const optionalDepartments = Array.from(optional).filter((d) => !required.has(d));
  const departmentsNotRequired = ALL_DEPARTMENT_IDS.filter(
    (d) => !required.has(d) && !optional.has(d)
  );

  const tasks: AgentTask[] = requiredDepartments.map((deptId, idx) => {
    const depForDept = dependencies
      .filter((dep) => dep.to === deptId && required.has(dep.from))
      .map((dep) => dep.from);
    return {
      id: `TSK-${incident.id}-${idx + 1}`,
      departmentId: deptId,
      description: buildTaskDescription(deptId, incident),
      dependsOn: depForDept,
      status: "PENDING",
    };
  });

  const basePriority = SEVERITY_BASE_PRIORITY[incident.severity];
  const peopleBoost = Math.min(10, Math.floor(incident.affectedPeople / 3));
  const aiBoost = aiRecommendation?.priorityBoost ?? 0;
  const priority = Math.max(1, Math.min(100, basePriority + peopleBoost + aiBoost));

  const deterministicExplanation = `${incident.category.replace(/_/g, " ")} (${incident.severity}) at ${incident.locationName} requires ${requiredDepartments.join(", ")}. ${
    departmentsNotRequired.length
  } departments were not activated to preserve city-wide capacity.`;

  const explanation = aiRecommendation
    ? `${aiRecommendation.explanation} [Validated by URSAI Decision Engine]`
    : deterministicExplanation;

  const plan: DecisionPlan = {
    incidentId: incident.id,
    severity: incident.severity,
    priority,
    requiredDepartments,
    optionalDepartments,
    departmentsNotRequired,
    tasks,
    dependencies,
    explanation,
    aiAssisted,
    fallbackUsed: aiFallbackUsed,
    aiModel,
    constraintsApplied,
    timestamp: new Date().toISOString(),
  };

  return DecisionPlanSchema.parse(plan);
}

function buildTaskDescription(deptId: DepartmentId, incident: Incident): string {
  switch (deptId) {
    case "EMS":
      return `Dispatch ambulance to ${incident.locationName} & transport casualties`;
    case "POLICE":
      return `Secure perimeter at ${incident.locationName}`;
    case "FIRE_RESCUE":
      return `Deploy rescue/suppression unit to ${incident.locationName}`;
    case "TRAFFIC":
      return `Activate simulated Green Corridor & manage congestion near ${incident.locationName}`;
    case "HOSPITAL":
      return `Prepare trauma/ICU capacity for incoming casualties`;
    case "DISASTER_MANAGEMENT":
      return `Coordinate multi-agency crisis response for ${incident.id}`;
    case "PUBLIC_WORKS":
      return `Clear road blockage/debris at ${incident.locationName}`;
    case "ELECTRICITY":
      return `Assess & isolate electrical hazard near ${incident.locationName}`;
    case "WATER_SEWERAGE":
      return `Deploy dewatering/drainage crew at ${incident.locationName}`;
    case "WEATHER_ENV":
      return `Monitor environmental & rainfall risk for ${incident.locationName}`;
    case "EMERGENCY_COMMS":
      return `Broadcast dispatch & sync interdepartmental status`;
    case "CITY_ADMIN":
      return `Maintain city-wide command oversight & SLA tracking`;
  }
}
