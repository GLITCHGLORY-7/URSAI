import type {
  Coordinates,
  DepartmentId,
  Incident,
  Resource,
  ResourceConflict,
} from "@/types/ursai";

export function haversineMeters(a: Coordinates, b: Coordinates): number {
  const R = 6371000;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export interface AllocationResult {
  allocated: Resource[];
  conflicts: ResourceConflict[];
}

/**
 * Allocates the nearest available resource for each required department.
 * Guarantees a resource is never assigned to two active incidents simultaneously.
 * Detects conflicts when no resource is available and records priority context.
 */
export function allocateResourcesForIncident(
  incident: Incident,
  requiredDepartments: DepartmentId[],
  resources: Resource[],
  allIncidents: Incident[]
): AllocationResult {
  const allocated: Resource[] = [];
  const conflicts: ResourceConflict[] = [];

  for (const deptId of requiredDepartments) {
    const deptResources = resources.filter((r) => r.departmentId === deptId);
    const available = deptResources.filter((r) => r.available && r.assignedIncidentId === null);

    if (available.length > 0) {
      // Pick closest available resource to the incident
      available.sort(
        (a, b) =>
          haversineMeters(a.currentLocation, incident.coordinates) -
          haversineMeters(b.currentLocation, incident.coordinates)
      );
      const chosen = available[0];
      chosen.available = false;
      chosen.assignedIncidentId = incident.id;
      chosen.currentTask = `Assigned to ${incident.id} (${incident.locationName})`;
      allocated.push(chosen);
    } else if (deptResources.length > 0) {
      // Conflict: all resources for this department are currently busy
      const busyResource = deptResources[0];
      const competing = allIncidents.find(
        (inc) => inc.id === busyResource.assignedIncidentId
      );

      // Priority-based preemption check: only preempt if new incident is strictly higher priority
      // and the competing incident is not CRITICAL
      if (
        competing &&
        incident.priority > competing.priority + 20 &&
        competing.severity !== "CRITICAL" &&
        competing.status !== "RESOLVED"
      ) {
        const previousIncidentId = busyResource.assignedIncidentId;
        busyResource.assignedIncidentId = incident.id;
        busyResource.currentTask = `Preempted for higher-priority ${incident.id}`;
        allocated.push(busyResource);

        conflicts.push({
          id: `CNF-${Date.now()}-${deptId}`,
          incidentId: incident.id,
          competingIncidentId: previousIncidentId,
          departmentId: deptId,
          resourceType: busyResource.type,
          reason: `All ${deptId} units busy; ${incident.id} (P${incident.priority}) outranked ${previousIncidentId} (P${competing.priority}).`,
          resolution: `Preempted ${busyResource.id} to ${incident.id}.`,
          timestamp: new Date().toISOString(),
        });
      } else {
        conflicts.push({
          id: `CNF-${Date.now()}-${deptId}`,
          incidentId: incident.id,
          competingIncidentId: busyResource.assignedIncidentId,
          departmentId: deptId,
          resourceType: busyResource.type,
          reason: `No available ${deptId} resource; currently assigned to ${busyResource.assignedIncidentId ?? "unknown"}.`,
          resolution: `Queued ${incident.id} for next released ${deptId} unit.`,
          timestamp: new Date().toISOString(),
        });
      }
    }
  }

  return { allocated, conflicts };
}

export function releaseResourcesForIncident(
  incidentId: string,
  resources: Resource[]
): string[] {
  const releasedIds: string[] = [];
  for (const res of resources) {
    if (res.assignedIncidentId === incidentId) {
      res.available = true;
      res.assignedIncidentId = null;
      res.currentTask = null;
      res.currentLocation = { ...res.baseLocation };
      releasedIds.push(res.id);
    }
  }
  return releasedIds;
}
