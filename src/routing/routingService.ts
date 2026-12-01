import { haversineMeters } from "@/resources/resourceManager";
import { buildChennaiRoadFallbackWaypoints } from "@/routing/chennaiRoadGraph";
import type { Coordinates, RouteInfo, RoutingStatus } from "@/types/ursai";

const routeCache = new Map<string, RouteInfo>();

function cacheKey(from: Coordinates, to: Coordinates): string {
  return `${from.lat.toFixed(4)},${from.lng.toFixed(4)}->${to.lat.toFixed(4)},${to.lng.toFixed(4)}`;
}

export function buildDirectFallbackRoute(input: {
  resourceId: string;
  incidentId: string;
  from: Coordinates;
  to: Coordinates;
  speedKmh: number;
  greenCorridor: boolean;
  congestionMultiplier: number;
}): RouteInfo {
  const { waypoints, distanceMeters } = buildChennaiRoadFallbackWaypoints(
    input.from,
    input.to
  );
  const effectiveSpeedMps =
    ((Math.max(15, input.speedKmh) * (input.greenCorridor ? 1.25 : 1)) /
      input.congestionMultiplier) *
    (1000 / 3600);
  const durationSeconds = Math.max(15, Math.round(distanceMeters / effectiveSpeedMps));

  return {
    id: `RTE-${input.resourceId}-${input.incidentId}`,
    resourceId: input.resourceId,
    incidentId: input.incidentId,
    waypoints,
    distanceMeters,
    durationSeconds,
    source: "FALLBACK_DIRECT",
    greenCorridor: input.greenCorridor,
  };
}

export async function calculateRoute(input: {
  resourceId: string;
  incidentId: string;
  from: Coordinates;
  to: Coordinates;
  speedKmh: number;
  greenCorridor: boolean;
  congestionMultiplier: number;
  forceFailure?: boolean;
}): Promise<{ route: RouteInfo; routingStatus: RoutingStatus }> {
  if (input.forceFailure) {
    return {
      route: buildDirectFallbackRoute(input),
      routingStatus: "DEGRADED_FALLBACK",
    };
  }

  const key = cacheKey(input.from, input.to);
  const cached = routeCache.get(key);
  if (cached) {
    return {
      route: {
        ...cached,
        id: `RTE-${input.resourceId}-${input.incidentId}`,
        resourceId: input.resourceId,
        incidentId: input.incidentId,
        greenCorridor: input.greenCorridor,
      },
      routingStatus: cached.source === "OSRM" ? "OSRM_ONLINE" : "DEGRADED_FALLBACK",
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);

  try {
    let waypoints: Coordinates[] | null = null;
    let distanceMeters = 0;
    let durationSeconds = 0;

    if (typeof window !== "undefined") {
      // Browser: use server-side /api/routing proxy to avoid CORS/rate-limit drops
      const proxyUrl = `/api/routing?fromLat=${input.from.lat}&fromLng=${input.from.lng}&toLat=${input.to.lat}&toLng=${input.to.lng}`;
      const res = await fetch(proxyUrl, { signal: controller.signal });
      clearTimeout(timeout);
      if (!res.ok) throw new Error(`Proxy HTTP ${res.status}`);
      const data = (await res.json()) as {
        ok?: boolean;
        waypoints?: Coordinates[];
        distanceMeters?: number;
        durationSeconds?: number;
      };
      if (!data.ok || !data.waypoints || data.waypoints.length < 2) {
        throw new Error("Proxy OSRM unavailable");
      }
      waypoints = data.waypoints;
      distanceMeters = data.distanceMeters ?? 500;
      durationSeconds = data.durationSeconds ?? 60;
    } else {
      const url = `https://router.project-osrm.org/route/v1/driving/${input.from.lng},${input.from.lat};${input.to.lng},${input.to.lat}?overview=full&geometries=geojson`;
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeout);
      if (!res.ok) throw new Error(`OSRM HTTP ${res.status}`);
      const data = (await res.json()) as {
        routes?: Array<{
          distance: number;
          duration: number;
          geometry?: { coordinates?: Array<[number, number]> };
        }>;
      };
      const osrmRoute = data.routes?.[0];
      const coords = osrmRoute?.geometry?.coordinates;
      if (!osrmRoute || !coords || coords.length < 2) {
        throw new Error("Invalid OSRM route payload");
      }
      waypoints = coords.map(([lng, lat]) => ({ lat, lng }));
      distanceMeters = Math.round(osrmRoute.distance);
      durationSeconds = Math.round(osrmRoute.duration);
    }

    const multiplier = input.greenCorridor ? 0.8 : input.congestionMultiplier;
    const route: RouteInfo = {
      id: `RTE-${input.resourceId}-${input.incidentId}`,
      resourceId: input.resourceId,
      incidentId: input.incidentId,
      waypoints,
      distanceMeters,
      durationSeconds: Math.max(15, Math.round(durationSeconds * multiplier)),
      source: "OSRM",
      greenCorridor: input.greenCorridor,
    };

    routeCache.set(key, route);
    return { route, routingStatus: "OSRM_ONLINE" };
  } catch {
    clearTimeout(timeout);
    const fallback = buildDirectFallbackRoute(input);
    return { route: fallback, routingStatus: "DEGRADED_FALLBACK" };
  }
}

export function clearRouteCache(): void {
  routeCache.clear();
}

/**
 * Interpolates a coordinate along a road polyline by cumulative geodesic distance
 * so vehicles move at uniform speed along every road segment and turn.
 */
export function interpolateAlongWaypoints(
  waypoints: Coordinates[],
  progress: number
): Coordinates {
  if (waypoints.length === 0) return { lat: 13.0827, lng: 80.2707 };
  if (waypoints.length === 1 || progress <= 0) return waypoints[0];
  if (progress >= 1) return waypoints[waypoints.length - 1];

  const segLengths: number[] = [];
  let totalLength = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    const len = haversineMeters(waypoints[i], waypoints[i + 1]);
    segLengths.push(len);
    totalLength += len;
  }

  if (totalLength <= 0) return waypoints[0];

  const targetDist = progress * totalLength;
  let accumulated = 0;

  for (let i = 0; i < segLengths.length; i++) {
    const segLen = segLengths[i];
    if (accumulated + segLen >= targetDist || i === segLengths.length - 1) {
      const localT = segLen > 0 ? (targetDist - accumulated) / segLen : 0;
      const a = waypoints[i];
      const b = waypoints[i + 1];
      return {
        lat: a.lat + (b.lat - a.lat) * localT,
        lng: a.lng + (b.lng - a.lng) * localT,
      };
    }
    accumulated += segLen;
  }

  return waypoints[waypoints.length - 1];
}
