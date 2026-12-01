import { CHENNAI_CENTER } from "@/data/chennai";
import { ALL_DEPARTMENT_IDS, DEPARTMENT_REGISTRY } from "@/departments/registry";
import type {
  AgentState,
  Coordinates,
  DepartmentAgent,
  DepartmentId,
} from "@/types/ursai";

export function createInitialAgents(): Record<DepartmentId, DepartmentAgent> {
  const agents = {} as Record<DepartmentId, DepartmentAgent>;

  for (const deptId of ALL_DEPARTMENT_IDS) {
    const def = DEPARTMENT_REGISTRY[deptId];
    agents[deptId] = {
      id: `AGT-${deptId}`,
      departmentId: deptId,
      departmentName: def.name,
      capabilities: [...def.capabilities],
      status: "AVAILABLE",
      currentTask: null,
      assignedIncidentId: null,
      assignedResourceIds: [],
      currentLocation: { ...CHENNAI_CENTER },
      availability: true,
      etaSeconds: null,
      dependencies: [],
      eventHistory: [],
    };
  }

  return agents;
}

export function transitionAgentState(
  agent: DepartmentAgent,
  nextStatus: AgentState,
  options?: {
    task?: string | null;
    incidentId?: string | null;
    resourceIds?: string[];
    location?: Coordinates;
    etaSeconds?: number | null;
    dependencies?: DepartmentId[];
    eventNote?: string;
  }
): DepartmentAgent {
  const isAvailable =
    nextStatus === "AVAILABLE" || nextStatus === "STANDBY" || nextStatus === "COMPLETED";

  const history = options?.eventNote
    ? [options.eventNote, ...agent.eventHistory].slice(0, 30)
    : agent.eventHistory;

  return {
    ...agent,
    status: nextStatus,
    availability: isAvailable,
    currentTask: options?.task !== undefined ? options.task : agent.currentTask,
    assignedIncidentId:
      options?.incidentId !== undefined ? options.incidentId : agent.assignedIncidentId,
    assignedResourceIds:
      options?.resourceIds !== undefined ? options.resourceIds : agent.assignedResourceIds,
    currentLocation: options?.location ? { ...options.location } : agent.currentLocation,
    etaSeconds: options?.etaSeconds !== undefined ? options.etaSeconds : agent.etaSeconds,
    dependencies:
      options?.dependencies !== undefined ? options.dependencies : agent.dependencies,
    eventHistory: history,
  };
}
