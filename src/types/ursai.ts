export type DepartmentId =
  | "EMS"
  | "POLICE"
  | "FIRE_RESCUE"
  | "TRAFFIC"
  | "HOSPITAL"
  | "DISASTER_MANAGEMENT"
  | "PUBLIC_WORKS"
  | "ELECTRICITY"
  | "WATER_SEWERAGE"
  | "WEATHER_ENV"
  | "EMERGENCY_COMMS"
  | "CITY_ADMIN";

export type AgentState =
  | "AVAILABLE"
  | "STANDBY"
  | "DISPATCHED"
  | "RESPONDING"
  | "ON_SCENE"
  | "WORKING"
  | "WAITING"
  | "COMPLETED"
  | "RETURNING"
  | "UNAVAILABLE"
  | "DEGRADED";

export type IncidentCategory =
  | "ROAD_ACCIDENT"
  | "BUILDING_FIRE"
  | "URBAN_FLOOD"
  | "ROAD_BLOCKAGE"
  | "ELECTRICAL_INCIDENT"
  | "WATER_FAILURE"
  | "HAZARDOUS_ENV"
  | "MAJOR_DISASTER";

export type SeverityLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export type IncidentStatus =
  | "DETECTED"
  | "ANALYZING"
  | "DISPATCHED"
  | "IN_PROGRESS"
  | "ESCALATED"
  | "RESOLVED";

export type DetectionMode = "SIMULATED" | "CONNECTED_STUB";

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface IncidentHistoryEntry {
  timestamp: string;
  status: IncidentStatus;
  message: string;
  actor: string;
}

export interface Incident {
  id: string;
  title: string;
  category: IncidentCategory;
  locationName: string;
  coordinates: Coordinates;
  severity: SeverityLevel;
  priority: number; // 1 (lowest) to 100 (highest)
  affectedPeople: number;
  createdAt: string;
  resolvedAt?: string;
  status: IncidentStatus;
  detectionSource: DetectionMode;
  assignedDepartments: DepartmentId[];
  assignedResourceIds: string[];
  targetHospitalId?: string;
  riskFactors: string[];
  history: IncidentHistoryEntry[];
  isSimulated: true;
}

export interface DepartmentDefinition {
  id: DepartmentId;
  name: string;
  shortName: string;
  responsibilities: string[];
  capabilities: string[];
  resourceTypes: ResourceType[];
  activationConditions: string;
  defaultTasks: string[];
  color: string;
}

export interface DepartmentAgent {
  id: string;
  departmentId: DepartmentId;
  departmentName: string;
  capabilities: string[];
  status: AgentState;
  currentTask: string | null;
  assignedIncidentId: string | null;
  assignedResourceIds: string[];
  currentLocation: Coordinates;
  availability: boolean;
  etaSeconds: number | null;
  dependencies: DepartmentId[];
  eventHistory: string[];
}

export type ResourceType =
  | "AMBULANCE"
  | "POLICE_UNIT"
  | "FIRE_ENGINE"
  | "TRAFFIC_UNIT"
  | "DISASTER_TEAM"
  | "ROAD_CREW"
  | "POWER_CREW"
  | "WATER_CREW"
  | "WEATHER_SENSOR"
  | "COMMS_RELAY"
  | "COMMAND_DESK"
  | "HOSPITAL_BED_POOL";

export interface Resource {
  id: string;
  name: string;
  departmentId: DepartmentId;
  type: ResourceType;
  baseLocation: Coordinates;
  currentLocation: Coordinates;
  available: boolean;
  assignedIncidentId: string | null;
  currentTask: string | null;
  capabilities: string[];
  estimatedResponseSeconds: number;
  speedKmh: number;
  isSimulated: true;
}

export interface ResourceConflict {
  id: string;
  incidentId: string;
  competingIncidentId: string | null;
  departmentId: DepartmentId;
  resourceType: ResourceType;
  reason: string;
  resolution: string;
  timestamp: string;
}

export type HospitalStatus =
  | "NOTIFIED"
  | "PREPARING"
  | "READY"
  | "RECEIVING"
  | "UNAVAILABLE";

export interface Hospital {
  id: string;
  name: string;
  area: string;
  coordinates: Coordinates;
  status: HospitalStatus;
  totalBeds: number;
  availableBeds: number;
  icuBeds: number;
  availableIcuBeds: number;
  capabilities: string[];
  currentLoadPct: number;
  assignedIncidentIds: string[];
  isSimulated: true;
}

export type TrafficCondition =
  | "NORMAL"
  | "MODERATE"
  | "HEAVY"
  | "BLOCKED"
  | "ACCIDENT_CONGESTION";

export interface TrafficZone {
  id: string;
  area: string;
  coordinates: Coordinates;
  radiusMeters: number;
  condition: TrafficCondition;
  congestionMultiplier: number; // 1.0 = normal, 1.8 = heavy
  greenCorridorActive: boolean;
  incidentId: string | null;
}

export type WeatherCondition =
  | "CLEAR"
  | "OVERCAST"
  | "HEAVY_RAIN"
  | "CYCLONE_ALERT"
  | "HEATWAVE";

export interface InfrastructureNode {
  id: string;
  name: string;
  type: "POWER_SUBSTATION" | "WATER_PUMP" | "ROAD_JUNCTION" | "COMMS_TOWER";
  area: string;
  coordinates: Coordinates;
  status: "OPERATIONAL" | "DEGRADED" | "OFFLINE";
  loadPct: number;
  isSimulated: true;
}

export interface RouteInfo {
  id: string;
  resourceId: string;
  incidentId: string;
  waypoints: Coordinates[];
  distanceMeters: number;
  durationSeconds: number;
  source: "OSRM" | "FALLBACK_DIRECT";
  greenCorridor: boolean;
}

export interface VehicleSimulation {
  resourceId: string;
  departmentId: DepartmentId;
  incidentId: string;
  route: RouteInfo;
  progress: number; // 0 to 1
  currentPosition: Coordinates;
  etaSeconds: number;
  phase: "TO_SCENE" | "ON_SCENE" | "TO_HOSPITAL" | "RETURNING";
  targetHospitalId?: string;
}

export interface AgentTask {
  id: string;
  departmentId: DepartmentId;
  description: string;
  dependsOn: DepartmentId[];
  status: "PENDING" | "ACTIVE" | "COMPLETED" | "BLOCKED";
}

export interface DecisionPlan {
  incidentId: string;
  severity: SeverityLevel;
  priority: number;
  requiredDepartments: DepartmentId[];
  optionalDepartments: DepartmentId[];
  departmentsNotRequired: DepartmentId[];
  tasks: AgentTask[];
  dependencies: Array<{ from: DepartmentId; to: DepartmentId; reason: string }>;
  explanation: string;
  aiAssisted: boolean;
  fallbackUsed: boolean;
  aiModel?: string;
  constraintsApplied: string[];
  timestamp: string;
}

export type SwarmEventType =
  | "INCIDENT_DETECTED"
  | "INCIDENT_CLASSIFIED"
  | "DECISION_CREATED"
  | "DEPARTMENT_ACTIVATED"
  | "RESOURCE_ASSIGNED"
  | "AGENT_DISPATCHED"
  | "AGENT_ARRIVED"
  | "ROUTE_UPDATED"
  | "GREEN_CORRIDOR_ACTIVATED"
  | "HOSPITAL_NOTIFIED"
  | "TASK_STARTED"
  | "TASK_COMPLETED"
  | "RESOURCE_CONFLICT"
  | "INCIDENT_ESCALATED"
  | "INCIDENT_RESOLVED"
  | "AI_DEGRADED"
  | "ROUTING_DEGRADED"
  | "SYSTEM_RESET";

export interface SwarmEvent {
  id: string;
  incidentId: string | "SYSTEM";
  sourceAgent: string;
  targetAgent: string;
  type: SwarmEventType;
  timestamp: string;
  message: string;
  payload?: Record<string, unknown>;
}

export type AISystemStatus = "READY" | "DEGRADED" | "OFFLINE";
export type RoutingStatus = "OSRM_ONLINE" | "DEGRADED_FALLBACK";

export interface PredictionItem {
  metric: string;
  predictedOutcome: string;
  pressureScore: number; // 0 to 100
  confidence: "LOW" | "MEDIUM" | "HIGH";
  method: "RULE_BASED_ESTIMATE" | "SIMULATED_LOAD_MODEL";
  inputsUsed: string[];
  timestamp: string;
}

export interface PredictionReport {
  generatedAt: string;
  items: PredictionItem[];
  overallBottleneckRisk: SeverityLevel;
  disclaimer: string;
}

export interface LearningEvaluation {
  id: string;
  incidentId: string;
  category: IncidentCategory;
  severity: SeverityLevel;
  responseTimeSeconds: number;
  departmentsActivated: DepartmentId[];
  conflictsCount: number;
  fallbackUsed: boolean;
  bottlenecks: string[];
  recommendations: string[];
  completedAt: string;
}

export interface ScenarioConfig {
  seed: number;
  category: IncidentCategory;
  locationName: string;
  coordinates: Coordinates;
  severity: SeverityLevel;
  affectedPeople: number;
  weather: WeatherCondition;
  trafficCondition: TrafficCondition;
  ambulanceAvailabilityPct: number;
  hospitalCapacityPct: number;
  simultaneousCount: number;
}

export interface WhatIfDelta {
  scenarioName: string;
  baselineResponseSeconds: number;
  alternativeResponseSeconds: number;
  responseDeltaSeconds: number;
  baselineConflicts: number;
  alternativeConflicts: number;
  baselineSuccessRate: number;
  alternativeSuccessRate: number;
  bottlenecksDetected: string[];
  summary: string;
}

export interface StressTestResult {
  id: string;
  runAt: string;
  incidentCount: number;
  activeAgentsCount: number;
  completedMissions: number;
  failedMissions: number;
  resourceConflicts: number;
  processingDurationMs: number;
  errorCount: number;
  fallbackActivations: number;
  repeatabilityCyclesPassed: number;
  notes: string[];
}

export type NavSection =
  | "command-center"
  | "incidents"
  | "agents"
  | "resources"
  | "digital-twin"
  | "simulator"
  | "predictions"
  | "analytics"
  | "what-if"
  | "stress-test"
  | "events"
  | "settings";

export interface DigitalTwinState {
  city: string;
  center: Coordinates;
  weather: WeatherCondition;
  trafficZones: TrafficZone[];
  hospitals: Hospital[];
  infrastructure: InfrastructureNode[];
  incidents: Incident[];
  agents: Record<DepartmentId, DepartmentAgent>;
  resources: Resource[];
  vehicles: VehicleSimulation[];
  plans: Record<string, DecisionPlan>;
  conflicts: ResourceConflict[];
  events: SwarmEvent[];
  evaluations: LearningEvaluation[];
  aiStatus: AISystemStatus;
  routingStatus: RoutingStatus;
  simulationRunning: boolean;
  simulationPaused: boolean;
  simulationTick: number;
  simulationSpeed: number;
  chaosFlags: {
    forceAiFailure: boolean;
    forceRoutingFailure: boolean;
    disableHospitals: boolean;
  };
}
