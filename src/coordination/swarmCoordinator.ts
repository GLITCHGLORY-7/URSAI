import { createInitialAgents, transitionAgentState } from "@/agents/departmentAgents";
import {
  CHENNAI_CENTER,
  createInitialHospitals,
  createInitialInfrastructure,
  createInitialResources,
  createInitialTrafficZones,
} from "@/data/chennai";
import {
  evaluateDecisionPlan,
  type GeminiRecommendation,
} from "@/decision-engine/decisionEngine";
import { EventBus } from "@/events/eventBus";
import {
  notifyHospitalForIncident,
  releaseHospitalForIncident,
  selectOptimalHospital,
} from "@/hospitals/hospitalEngine";
import {
  allocateResourcesForIncident,
  releaseResourcesForIncident,
} from "@/resources/resourceManager";
import {
  buildDirectFallbackRoute,
  calculateRoute,
  clearRouteCache,
  interpolateAlongWaypoints,
} from "@/routing/routingService";
import type {
  Coordinates,
  DetectionMode,
  DigitalTwinState,
  Incident,
  IncidentCategory,
  LearningEvaluation,
  SeverityLevel,
  TrafficCondition,
  VehicleSimulation,
} from "@/types/ursai";

export function createInitialTwinState(): DigitalTwinState {
  return {
    city: "Chennai, Tamil Nadu, India",
    center: { ...CHENNAI_CENTER },
    weather: "CLEAR",
    trafficZones: createInitialTrafficZones(),
    hospitals: createInitialHospitals(),
    infrastructure: createInitialInfrastructure(),
    incidents: [],
    agents: createInitialAgents(),
    resources: createInitialResources(),
    vehicles: [],
    plans: {},
    conflicts: [],
    events: [],
    evaluations: [],
    aiStatus: "READY",
    routingStatus: "OSRM_ONLINE",
    simulationRunning: true,
    simulationPaused: false,
    simulationTick: 0,
    simulationSpeed: 1,
    chaosFlags: {
      forceAiFailure: false,
      forceRoutingFailure: false,
      disableHospitals: false,
    },
  };
}

export interface CreateIncidentInput {
  title?: string;
  category: IncidentCategory;
  locationName: string;
  coordinates: Coordinates;
  severity: SeverityLevel;
  affectedPeople?: number;
  detectionSource?: DetectionMode;
  aiRecommendation?: GeminiRecommendation | null;
  aiModel?: string;
  aiFallbackUsed?: boolean;
}

export class SwarmCoordinator {
  public state: DigitalTwinState;
  public eventBus: EventBus;
  private incidentCounter = 0;

  constructor(initialState?: DigitalTwinState) {
    this.state = initialState ?? createInitialTwinState();
    this.eventBus = new EventBus();
  }

  private syncEvents(): void {
    this.state.events = this.eventBus.getHistory();
  }

  public getDominantTrafficCondition(): TrafficCondition {
    if (this.state.trafficZones.some((z) => z.condition === "BLOCKED")) return "BLOCKED";
    if (this.state.trafficZones.some((z) => z.condition === "HEAVY")) return "HEAVY";
    if (this.state.trafficZones.some((z) => z.condition === "MODERATE")) return "MODERATE";
    return "NORMAL";
  }

  public async dispatchIncident(input: CreateIncidentInput): Promise<Incident> {
    this.incidentCounter += 1;
    const id = `INC-${String(this.incidentCounter).padStart(3, "0")}`;
    const now = new Date().toISOString();

    const incident: Incident = {
      id,
      title:
        input.title ??
        `${input.category.replace(/_/g, " ")} — ${input.locationName}`,
      category: input.category,
      locationName: input.locationName,
      coordinates: { ...input.coordinates },
      severity: input.severity,
      priority: 50,
      affectedPeople: input.affectedPeople ?? (input.severity === "CRITICAL" ? 8 : 2),
      createdAt: now,
      status: "DETECTED",
      detectionSource: input.detectionSource ?? "SIMULATED",
      assignedDepartments: [],
      assignedResourceIds: [],
      riskFactors: [
        `Weather: ${this.state.weather}`,
        `Traffic: ${this.getDominantTrafficCondition()}`,
      ],
      history: [
        {
          timestamp: now,
          status: "DETECTED",
          message: `Incident created at ${input.locationName} (${input.detectionSource ?? "SIMULATED"})`,
          actor: "DetectionEngine",
        },
      ],
      isSimulated: true,
    };

    this.state.incidents.unshift(incident);
    this.eventBus.publish({
      incidentId: id,
      sourceAgent: "DetectionEngine",
      targetAgent: "SwarmCoordinator",
      type: "INCIDENT_DETECTED",
      message: `${incident.severity} ${incident.category.replace(/_/g, " ")} detected at ${incident.locationName}.`,
    });

    // Evaluate Decision Plan
    const activeCount = this.state.incidents.filter((i) => i.status !== "RESOLVED").length;
    const aiFallbackUsed =
      this.state.chaosFlags.forceAiFailure || Boolean(input.aiFallbackUsed);
    if (aiFallbackUsed) {
      this.state.aiStatus = "DEGRADED";
      this.eventBus.publish({
        incidentId: id,
        sourceAgent: "IntelligenceLayer",
        targetAgent: "SwarmCoordinator",
        type: "AI_DEGRADED",
        message: "AI inference unavailable — deterministic Decision Engine fallback activated.",
      });
    } else if (input.aiRecommendation) {
      this.state.aiStatus = "READY";
    }

    const plan = evaluateDecisionPlan({
      incident,
      weather: this.state.weather,
      trafficCondition: this.getDominantTrafficCondition(),
      activeIncidentsCount: activeCount,
      resources: this.state.resources,
      aiRecommendation: this.state.chaosFlags.forceAiFailure
        ? null
        : input.aiRecommendation,
      aiModel: input.aiModel,
      aiFallbackUsed,
    });

    incident.priority = plan.priority;
    incident.status = "ANALYZING";
    incident.assignedDepartments = [...plan.requiredDepartments];
    this.state.plans[id] = plan;

    this.eventBus.publish({
      incidentId: id,
      sourceAgent: "DecisionEngine",
      targetAgent: "SwarmCoordinator",
      type: "DECISION_CREATED",
      message: `Plan generated (P${plan.priority}): ${plan.requiredDepartments.join(", ")}.`,
    });

    // Allocate Resources
    const { allocated, conflicts } = allocateResourcesForIncident(
      incident,
      plan.requiredDepartments,
      this.state.resources,
      this.state.incidents
    );

    incident.assignedResourceIds = allocated.map((r) => r.id);
    if (conflicts.length > 0) {
      this.state.conflicts.unshift(...conflicts);
      for (const c of conflicts) {
        this.eventBus.publish({
          incidentId: id,
          sourceAgent: "ResourceManager",
          targetAgent: "SwarmCoordinator",
          type: "RESOURCE_CONFLICT",
          message: `${c.departmentId} conflict: ${c.reason} -> ${c.resolution}`,
        });
      }
    }

    for (const res of allocated) {
      this.eventBus.publish({
        incidentId: id,
        sourceAgent: "ResourceManager",
        targetAgent: res.departmentId,
        type: "RESOURCE_ASSIGNED",
        message: `Allocated ${res.name} (${res.id}) to ${id}.`,
      });
    }

    // Hospital Coordination
    if (plan.requiredDepartments.includes("HOSPITAL") && !this.state.chaosFlags.disableHospitals) {
      const hospRes = selectOptimalHospital(incident, this.state.hospitals);
      if (hospRes.hospital) {
        incident.targetHospitalId = hospRes.hospital.id;
        notifyHospitalForIncident(hospRes.hospital, id, incident.affectedPeople);
        this.eventBus.publish({
          incidentId: id,
          sourceAgent: "SwarmCoordinator",
          targetAgent: "HOSPITAL",
          type: "HOSPITAL_NOTIFIED",
          message: hospRes.reason,
        });
      }
    }

    // Green Corridor if Traffic is activated
    const greenCorridor = plan.requiredDepartments.includes("TRAFFIC");
    if (greenCorridor) {
      const nearestZone = this.state.trafficZones[0];
      if (nearestZone) {
        nearestZone.greenCorridorActive = true;
        nearestZone.incidentId = id;
      }
      this.eventBus.publish({
        incidentId: id,
        sourceAgent: "TRAFFIC",
        targetAgent: "EMS",
        type: "GREEN_CORRIDOR_ACTIVATED",
        message: `Simulated Green Corridor activated toward ${incident.locationName}.`,
      });
    }

    // Activate Agents & Calculate Routes for mobile units
    for (const deptId of plan.requiredDepartments) {
      const deptResources = allocated.filter((r) => r.departmentId === deptId);
      const task = plan.tasks.find((t) => t.departmentId === deptId);
      if (task) task.status = "ACTIVE";

      this.state.agents[deptId] = transitionAgentState(
        this.state.agents[deptId],
        deptResources.some((r) => r.speedKmh > 0) ? "DISPATCHED" : "WORKING",
        {
          task: task?.description ?? `Supporting ${id}`,
          incidentId: id,
          resourceIds: deptResources.map((r) => r.id),
          dependencies: task?.dependsOn ?? [],
          eventNote: `Activated for ${id} (${incident.severity})`,
        }
      );

      this.eventBus.publish({
        incidentId: id,
        sourceAgent: "SwarmCoordinator",
        targetAgent: deptId,
        type: "DEPARTMENT_ACTIVATED",
        message: `${deptId} agent activated: ${task?.description ?? "Support mission"}.`,
      });

      // Route mobile resources
      for (const res of deptResources) {
        if (res.speedKmh > 0) {
          const { route, routingStatus } = await calculateRoute({
            resourceId: res.id,
            incidentId: id,
            from: res.currentLocation,
            to: incident.coordinates,
            speedKmh: res.speedKmh,
            greenCorridor,
            congestionMultiplier: this.getDominantTrafficCondition() === "HEAVY" ? 1.5 : 1.1,
            forceFailure: this.state.chaosFlags.forceRoutingFailure,
          });

          this.state.routingStatus = routingStatus;
          if (routingStatus === "DEGRADED_FALLBACK") {
            this.eventBus.publish({
              incidentId: id,
              sourceAgent: "RoutingEngine",
              targetAgent: deptId,
              type: "ROUTING_DEGRADED",
              message: `OSRM unavailable for ${res.id}; using direct-path fallback route.`,
            });
          }

          const vehicle: VehicleSimulation = {
            resourceId: res.id,
            departmentId: deptId,
            incidentId: id,
            route,
            progress: 0,
            currentPosition: { ...res.currentLocation },
            etaSeconds: route.durationSeconds,
            phase: "TO_SCENE",
            targetHospitalId: incident.targetHospitalId,
          };

          this.state.vehicles.push(vehicle);
          this.state.agents[deptId] = transitionAgentState(
            this.state.agents[deptId],
            "RESPONDING",
            { etaSeconds: route.durationSeconds }
          );

          this.eventBus.publish({
            incidentId: id,
            sourceAgent: deptId,
            targetAgent: "CommandCenter",
            type: "AGENT_DISPATCHED",
            message: `${res.name} dispatched (${(route.distanceMeters / 1000).toFixed(1)} km, ETA ${Math.round(route.durationSeconds / 60)} min).`,
          });
        }
      }
    }

    incident.status = "DISPATCHED";
    incident.history.push({
      timestamp: new Date().toISOString(),
      status: "DISPATCHED",
      message: `Dispatched ${allocated.length} simulated units across ${plan.requiredDepartments.length} departments.`,
      actor: "SwarmCoordinator",
    });

    this.syncEvents();
    return incident;
  }

  /**
   * Synchronous fast dispatch used by Stress Tester & What-If isolated clones
   * (uses direct fallback routing so 10+ cycles run deterministically in milliseconds).
   */
  public dispatchIncidentSync(input: CreateIncidentInput): Incident {
    this.incidentCounter += 1;
    const id = `INC-${String(this.incidentCounter).padStart(3, "0")}`;
    const now = new Date().toISOString();

    const incident: Incident = {
      id,
      title: input.title ?? `${input.category.replace(/_/g, " ")} — ${input.locationName}`,
      category: input.category,
      locationName: input.locationName,
      coordinates: { ...input.coordinates },
      severity: input.severity,
      priority: 50,
      affectedPeople: input.affectedPeople ?? 2,
      createdAt: now,
      status: "DETECTED",
      detectionSource: input.detectionSource ?? "SIMULATED",
      assignedDepartments: [],
      assignedResourceIds: [],
      riskFactors: [`Weather: ${this.state.weather}`],
      history: [],
      isSimulated: true,
    };

    this.state.incidents.unshift(incident);
    const plan = evaluateDecisionPlan({
      incident,
      weather: this.state.weather,
      trafficCondition: this.getDominantTrafficCondition(),
      activeIncidentsCount: this.state.incidents.filter((i) => i.status !== "RESOLVED").length,
      resources: this.state.resources,
      aiFallbackUsed: true,
    });
    incident.priority = plan.priority;
    incident.assignedDepartments = [...plan.requiredDepartments];
    this.state.plans[id] = plan;

    const { allocated, conflicts } = allocateResourcesForIncident(
      incident,
      plan.requiredDepartments,
      this.state.resources,
      this.state.incidents
    );
    incident.assignedResourceIds = allocated.map((r) => r.id);
    this.state.conflicts.unshift(...conflicts);

    if (plan.requiredDepartments.includes("HOSPITAL") && !this.state.chaosFlags.disableHospitals) {
      const hosp = selectOptimalHospital(incident, this.state.hospitals);
      if (hosp.hospital) {
        incident.targetHospitalId = hosp.hospital.id;
        notifyHospitalForIncident(hosp.hospital, id, incident.affectedPeople);
      }
    }

    for (const res of allocated) {
      if (res.speedKmh > 0) {
        const route = buildDirectFallbackRoute({
          resourceId: res.id,
          incidentId: id,
          from: res.currentLocation,
          to: incident.coordinates,
          speedKmh: res.speedKmh,
          greenCorridor: plan.requiredDepartments.includes("TRAFFIC"),
          congestionMultiplier: this.getDominantTrafficCondition() === "HEAVY" ? 1.5 : 1.1,
        });
        this.state.vehicles.push({
          resourceId: res.id,
          departmentId: res.departmentId,
          incidentId: id,
          route,
          progress: 0,
          currentPosition: { ...res.currentLocation },
          etaSeconds: route.durationSeconds,
          phase: "TO_SCENE",
          targetHospitalId: incident.targetHospitalId,
        });
      }
    }

    incident.status = "DISPATCHED";
    this.syncEvents();
    return incident;
  }

  /**
   * Advances all active vehicle simulations and incident lifecycles by 1 tick.
   */
  public stepSimulation(deltaSeconds = 10): void {
    if (this.state.simulationPaused) return;
    this.state.simulationTick += 1;

    const stepAdvance = deltaSeconds * this.state.simulationSpeed;

    for (const vehicle of this.state.vehicles) {
      const inc = this.state.incidents.find((i) => i.id === vehicle.incidentId);
      if (!inc || inc.status === "RESOLVED") continue;

      if (vehicle.phase === "TO_SCENE") {
        const progressDelta = stepAdvance / Math.max(20, vehicle.route.durationSeconds);
        vehicle.progress = Math.min(1, vehicle.progress + progressDelta);
        vehicle.currentPosition = interpolateAlongWaypoints(
          vehicle.route.waypoints,
          vehicle.progress
        );
        vehicle.etaSeconds = Math.max(
          0,
          Math.round(vehicle.route.durationSeconds * (1 - vehicle.progress))
        );

        const res = this.state.resources.find((r) => r.id === vehicle.resourceId);
        if (res) res.currentLocation = { ...vehicle.currentPosition };

        if (vehicle.progress >= 1) {
          this.eventBus.publish({
            id: `ARR-${vehicle.resourceId}-${vehicle.incidentId}`,
            incidentId: vehicle.incidentId,
            sourceAgent: vehicle.departmentId,
            targetAgent: "SwarmCoordinator",
            type: "AGENT_ARRIVED",
            message: `${vehicle.resourceId} (${vehicle.departmentId}) arrived on scene at ${inc.locationName}.`,
          });

          if (inc.status === "DISPATCHED") {
            inc.status = "IN_PROGRESS";
          }

          // EMS searches for a nearby suitable hospital from the incident spot and transports patient
          if (
            vehicle.departmentId === "EMS" &&
            !this.state.chaosFlags.disableHospitals
          ) {
            const hospRes = selectOptimalHospital(inc, this.state.hospitals);
            if (hospRes.hospital) {
              const hospital = hospRes.hospital;
              inc.targetHospitalId = hospital.id;
              hospital.status = "RECEIVING";

              const greenCorridor = inc.assignedDepartments.includes("TRAFFIC");
              const congestionMultiplier =
                this.getDominantTrafficCondition() === "HEAVY" ? 1.5 : 1.1;

              const fallbackHospRoute = buildDirectFallbackRoute({
                resourceId: vehicle.resourceId,
                incidentId: inc.id,
                from: inc.coordinates,
                to: hospital.coordinates,
                speedKmh: res?.speedKmh ?? 48,
                greenCorridor,
                congestionMultiplier,
              });

              vehicle.phase = "TO_HOSPITAL";
              vehicle.progress = 0;
              vehicle.route = fallbackHospRoute;
              vehicle.targetHospitalId = hospital.id;
              vehicle.etaSeconds = fallbackHospRoute.durationSeconds;

              this.state.agents.EMS = transitionAgentState(
                this.state.agents.EMS,
                "RESPONDING",
                {
                  task: `Transporting patient to ${hospital.name}`,
                  etaSeconds: fallbackHospRoute.durationSeconds,
                  location: vehicle.currentPosition,
                }
              );

              this.eventBus.publish({
                id: `HOSP-RTE-${vehicle.resourceId}-${vehicle.incidentId}`,
                incidentId: vehicle.incidentId,
                sourceAgent: "EMS",
                targetAgent: "HOSPITAL",
                type: "ROUTE_UPDATED",
                message: `${vehicle.resourceId} selected nearby ${hospital.name} and departed ${inc.locationName} for hospital transfer.`,
              });

              // Upgrade to exact OSRM road geometry asynchronously in browser mode
              if (
                typeof window !== "undefined" &&
                !this.state.chaosFlags.forceRoutingFailure
              ) {
                void calculateRoute({
                  resourceId: vehicle.resourceId,
                  incidentId: inc.id,
                  from: inc.coordinates,
                  to: hospital.coordinates,
                  speedKmh: res?.speedKmh ?? 48,
                  greenCorridor,
                  congestionMultiplier,
                }).then(({ route, routingStatus }) => {
                  if (
                    vehicle.phase === "TO_HOSPITAL" &&
                    inc.status !== "RESOLVED"
                  ) {
                    vehicle.route = route;
                    vehicle.etaSeconds = Math.max(
                      10,
                      Math.round(route.durationSeconds * (1 - vehicle.progress))
                    );
                    this.state.routingStatus = routingStatus;
                  }
                });
              }
              continue;
            }
          }

          vehicle.phase = "ON_SCENE";
          this.state.agents[vehicle.departmentId] = transitionAgentState(
            this.state.agents[vehicle.departmentId],
            "ON_SCENE",
            { etaSeconds: 0, location: vehicle.currentPosition }
          );
        }
      } else if (vehicle.phase === "TO_HOSPITAL") {
        const progressDelta = stepAdvance / Math.max(20, vehicle.route.durationSeconds);
        vehicle.progress = Math.min(1, vehicle.progress + progressDelta);
        vehicle.currentPosition = interpolateAlongWaypoints(
          vehicle.route.waypoints,
          vehicle.progress
        );
        vehicle.etaSeconds = Math.max(
          0,
          Math.round(vehicle.route.durationSeconds * (1 - vehicle.progress))
        );

        const res = this.state.resources.find((r) => r.id === vehicle.resourceId);
        if (res) res.currentLocation = { ...vehicle.currentPosition };

        if (vehicle.progress >= 1) {
          vehicle.phase = "RETURNING";
          vehicle.etaSeconds = 0;
          this.state.agents.EMS = transitionAgentState(
            this.state.agents.EMS,
            "COMPLETED",
            {
              etaSeconds: 0,
              location: vehicle.currentPosition,
              task: "Patient delivered to hospital",
            }
          );
          const hospName =
            this.state.hospitals.find((h) => h.id === vehicle.targetHospitalId)?.name ??
            "Hospital";
          this.eventBus.publish({
            id: `HOSP-ARR-${vehicle.resourceId}-${vehicle.incidentId}`,
            incidentId: vehicle.incidentId,
            sourceAgent: "EMS",
            targetAgent: "HOSPITAL",
            type: "TASK_COMPLETED",
            message: `${vehicle.resourceId} arrived at ${hospName} and completed patient handover.`,
          });
        }
      }
    }

    // Auto-resolve incidents when all dispatched vehicles have finished scene/hospital phases
    for (const inc of this.state.incidents) {
      if (inc.status === "IN_PROGRESS") {
        const incVehicles = this.state.vehicles.filter((v) => v.incidentId === inc.id);
        const allFinished =
          incVehicles.length === 0 ||
          incVehicles.every((v) => v.phase === "ON_SCENE" || v.phase === "RETURNING");
        if (allFinished && this.state.simulationTick % 4 === 0) {
          this.resolveIncident(inc.id);
        }
      }
    }

    this.syncEvents();
  }

  public resolveIncident(incidentId: string): void {
    const inc = this.state.incidents.find((i) => i.id === incidentId);
    if (!inc || inc.status === "RESOLVED") return;

    inc.status = "RESOLVED";
    inc.resolvedAt = new Date().toISOString();
    inc.history.push({
      timestamp: inc.resolvedAt,
      status: "RESOLVED",
      message: "All assigned department tasks completed and resources released.",
      actor: "SwarmCoordinator",
    });

    const plan = this.state.plans[incidentId];
    if (plan) {
      for (const task of plan.tasks) {
        task.status = "COMPLETED";
      }
    }

    releaseResourcesForIncident(incidentId, this.state.resources);
    releaseHospitalForIncident(this.state.hospitals, incidentId);
    this.state.vehicles = this.state.vehicles.filter((v) => v.incidentId !== incidentId);

    for (const tz of this.state.trafficZones) {
      if (tz.incidentId === incidentId) {
        tz.greenCorridorActive = false;
        tz.incidentId = null;
      }
    }

    // Release agents whose assignedIncidentId matches this incident
    for (const deptId of inc.assignedDepartments) {
      const agent = this.state.agents[deptId];
      if (agent.assignedIncidentId === incidentId) {
        this.state.agents[deptId] = transitionAgentState(agent, "AVAILABLE", {
          task: null,
          incidentId: null,
          resourceIds: [],
          etaSeconds: null,
          dependencies: [],
          eventNote: `Completed ${incidentId}`,
        });
      }
    }

    // Record Learning Evaluation
    const incConflicts = this.state.conflicts.filter((c) => c.incidentId === incidentId);
    const createdMs = new Date(inc.createdAt).getTime();
    const resolvedMs = new Date(inc.resolvedAt).getTime();
    const responseTimeSeconds = Math.max(15, Math.round((resolvedMs - createdMs) / 1000) + 120);

    const evaluation: LearningEvaluation = {
      id: `EVAL-${incidentId}`,
      incidentId,
      category: inc.category,
      severity: inc.severity,
      responseTimeSeconds,
      departmentsActivated: [...inc.assignedDepartments],
      conflictsCount: incConflicts.length,
      fallbackUsed: Boolean(plan?.fallbackUsed),
      bottlenecks:
        incConflicts.length > 0
          ? [`${incConflicts.length} resource conflict(s) detected`]
          : [],
      recommendations:
        incConflicts.length > 0
          ? ["Consider pre-staging reserve units in high-demand Chennai zones."]
          : ["Coordination completed within nominal simulated thresholds."],
      completedAt: inc.resolvedAt,
    };
    this.state.evaluations.unshift(evaluation);

    this.eventBus.publish({
      incidentId,
      sourceAgent: "SwarmCoordinator",
      targetAgent: "ALL",
      type: "INCIDENT_RESOLVED",
      message: `Incident ${incidentId} resolved; all units released to AVAILABLE.`,
    });

    this.syncEvents();
  }

  public reset(): void {
    this.incidentCounter = 0;
    this.eventBus.clear();
    clearRouteCache();
    this.state = createInitialTwinState();
    this.eventBus.publish({
      incidentId: "SYSTEM",
      sourceAgent: "SwarmCoordinator",
      targetAgent: "ALL",
      type: "SYSTEM_RESET",
      message: "Digital Twin state reset: incidents cleared, agents AVAILABLE, resources released.",
    });
    this.syncEvents();
  }
}
