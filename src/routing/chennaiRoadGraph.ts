import { haversineMeters } from "@/resources/resourceManager";
import type { Coordinates } from "@/types/ursai";

interface RoadNode {
  id: string;
  coords: Coordinates;
  neighbors: string[];
}

/**
 * Connected arterial road-network graph of Chennai intersections.
 * Used when OSRM is unavailable so fallback routes follow real road corridors
 * rather than cutting diagonally across buildings.
 */
const ROAD_NODES: Record<string, RoadNode> = {
  ANNA_NAGAR: { id: "ANNA_NAGAR", coords: { lat: 13.085, lng: 80.2101 }, neighbors: ["THIRUMANGALAM", "SHENOY_NAGAR", "KOYAMBEDU", "PERAMBUR"] },
  THIRUMANGALAM: { id: "THIRUMANGALAM", coords: { lat: 13.0856, lng: 80.199 }, neighbors: ["ANNA_NAGAR", "KOYAMBEDU"] },
  KOYAMBEDU: { id: "KOYAMBEDU", coords: { lat: 13.0694, lng: 80.2054 }, neighbors: ["THIRUMANGALAM", "ANNA_NAGAR", "VADAPALANI", "ARUMBAKKAM"] },
  ARUMBAKKAM: { id: "ARUMBAKKAM", coords: { lat: 13.0725, lng: 80.2138 }, neighbors: ["KOYAMBEDU", "SHENOY_NAGAR", "VADAPALANI"] },
  SHENOY_NAGAR: { id: "SHENOY_NAGAR", coords: { lat: 13.0785, lng: 80.2265 }, neighbors: ["ANNA_NAGAR", "ARUMBAKKAM", "KILPAUK", "CHETPET"] },
  KILPAUK: { id: "KILPAUK", coords: { lat: 13.0802, lng: 80.2425 }, neighbors: ["SHENOY_NAGAR", "EGMORE", "PERAMBUR", "CHETPET"] },
  PERAMBUR: { id: "PERAMBUR", coords: { lat: 13.118, lng: 80.233 }, neighbors: ["ANNA_NAGAR", "KILPAUK", "STANLEY"] },
  STANLEY: { id: "STANLEY", coords: { lat: 13.1048, lng: 80.2858 }, neighbors: ["PERAMBUR", "PARK_TOWN"] },
  PARK_TOWN: { id: "PARK_TOWN", coords: { lat: 13.0815, lng: 80.2775 }, neighbors: ["STANLEY", "EGMORE", "MARINA_NORTH"] },
  EGMORE: { id: "EGMORE", coords: { lat: 13.0732, lng: 80.2609 }, neighbors: ["KILPAUK", "PARK_TOWN", "CHETPET", "THOUSAND_LIGHTS"] },
  CHETPET: { id: "CHETPET", coords: { lat: 13.0714, lng: 80.2429 }, neighbors: ["SHENOY_NAGAR", "KILPAUK", "EGMORE", "NUNGAMBAKKAM"] },
  NUNGAMBAKKAM: { id: "NUNGAMBAKKAM", coords: { lat: 13.0604, lng: 80.242 }, neighbors: ["CHETPET", "THOUSAND_LIGHTS", "KODAMBAKKAM"] },
  THOUSAND_LIGHTS: { id: "THOUSAND_LIGHTS", coords: { lat: 13.0585, lng: 80.2535 }, neighbors: ["EGMORE", "NUNGAMBAKKAM", "GEMINI", "ROYAPETTAH"] },
  GEMINI: { id: "GEMINI", coords: { lat: 13.0524, lng: 80.2512 }, neighbors: ["THOUSAND_LIGHTS", "T_NAGAR", "ROYAPETTAH", "TEYNAMPET"] },
  ROYAPETTAH: { id: "ROYAPETTAH", coords: { lat: 13.0544, lng: 80.2636 }, neighbors: ["THOUSAND_LIGHTS", "GEMINI", "MYLAPORE", "MARINA_NORTH"] },
  MARINA_NORTH: { id: "MARINA_NORTH", coords: { lat: 13.065, lng: 80.283 }, neighbors: ["PARK_TOWN", "ROYAPETTAH", "MYLAPORE"] },
  VADAPALANI: { id: "VADAPALANI", coords: { lat: 13.05, lng: 80.2121 }, neighbors: ["KOYAMBEDU", "ARUMBAKKAM", "KODAMBAKKAM", "ASHOK_NAGAR"] },
  KODAMBAKKAM: { id: "KODAMBAKKAM", coords: { lat: 13.0521, lng: 80.2255 }, neighbors: ["NUNGAMBAKKAM", "VADAPALANI", "T_NAGAR"] },
  T_NAGAR: { id: "T_NAGAR", coords: { lat: 13.0418, lng: 80.2341 }, neighbors: ["KODAMBAKKAM", "GEMINI", "TEYNAMPET", "SAIDAPET", "ASHOK_NAGAR"] },
  ASHOK_NAGAR: { id: "ASHOK_NAGAR", coords: { lat: 13.0373, lng: 80.2123 }, neighbors: ["VADAPALANI", "T_NAGAR", "GUINDY"] },
  TEYNAMPET: { id: "TEYNAMPET", coords: { lat: 13.0405, lng: 80.2502 }, neighbors: ["GEMINI", "T_NAGAR", "ALWARPET", "SAIDAPET"] },
  ALWARPET: { id: "ALWARPET", coords: { lat: 13.0335, lng: 80.2565 }, neighbors: ["TEYNAMPET", "MYLAPORE", "ADYAR"] },
  MYLAPORE: { id: "MYLAPORE", coords: { lat: 13.0339, lng: 80.2676 }, neighbors: ["ROYAPETTAH", "MARINA_NORTH", "ALWARPET", "ADYAR"] },
  SAIDAPET: { id: "SAIDAPET", coords: { lat: 13.0213, lng: 80.2231 }, neighbors: ["T_NAGAR", "TEYNAMPET", "GUINDY", "ADYAR"] },
  GUINDY: { id: "GUINDY", coords: { lat: 13.0068, lng: 80.2063 }, neighbors: ["ASHOK_NAGAR", "SAIDAPET", "VELACHERY", "MANAPAKKAM", "TAMBARAM"] },
  MANAPAKKAM: { id: "MANAPAKKAM", coords: { lat: 13.0211, lng: 80.1843 }, neighbors: ["GUINDY", "TAMBARAM"] },
  ADYAR: { id: "ADYAR", coords: { lat: 13.0012, lng: 80.2565 }, neighbors: ["ALWARPET", "MYLAPORE", "SAIDAPET", "VELACHERY", "OMR_THIRUVANMIYUR"] },
  VELACHERY: { id: "VELACHERY", coords: { lat: 12.9815, lng: 80.218 }, neighbors: ["GUINDY", "ADYAR", "OMR_SHOLINGANALLUR", "TAMBARAM"] },
  OMR_THIRUVANMIYUR: { id: "OMR_THIRUVANMIYUR", coords: { lat: 12.983, lng: 80.2594 }, neighbors: ["ADYAR", "OMR_SHOLINGANALLUR"] },
  OMR_SHOLINGANALLUR: { id: "OMR_SHOLINGANALLUR", coords: { lat: 12.901, lng: 80.2279 }, neighbors: ["VELACHERY", "OMR_THIRUVANMIYUR", "TAMBARAM"] },
  TAMBARAM: { id: "TAMBARAM", coords: { lat: 12.9249, lng: 80.1 }, neighbors: ["GUINDY", "MANAPAKKAM", "VELACHERY", "OMR_SHOLINGANALLUR"] },
};

function findNearestNodeId(point: Coordinates): string {
  let bestId = "EGMORE";
  let bestDist = Infinity;
  for (const node of Object.values(ROAD_NODES)) {
    const d = haversineMeters(point, node.coords);
    if (d < bestDist) {
      bestDist = d;
      bestId = node.id;
    }
  }
  return bestId;
}

/**
 * Computes a road-network shortest path between two Chennai coordinates
 * using Dijkstra over the arterial road graph.
 */
export function buildChennaiRoadFallbackWaypoints(
  from: Coordinates,
  to: Coordinates
): { waypoints: Coordinates[]; distanceMeters: number } {
  const startId = findNearestNodeId(from);
  const endId = findNearestNodeId(to);

  const dist: Record<string, number> = {};
  const prev: Record<string, string | null> = {};
  const unvisited = new Set<string>(Object.keys(ROAD_NODES));

  for (const id of unvisited) {
    dist[id] = Infinity;
    prev[id] = null;
  }
  dist[startId] = 0;

  while (unvisited.size > 0) {
    let current: string | null = null;
    let smallest = Infinity;
    for (const id of unvisited) {
      if (dist[id] < smallest) {
        smallest = dist[id];
        current = id;
      }
    }
    if (!current || current === endId || smallest === Infinity) break;
    unvisited.delete(current);

    for (const neighbor of ROAD_NODES[current].neighbors) {
      if (!unvisited.has(neighbor)) continue;
      const alt =
        dist[current] +
        haversineMeters(ROAD_NODES[current].coords, ROAD_NODES[neighbor].coords);
      if (alt < dist[neighbor]) {
        dist[neighbor] = alt;
        prev[neighbor] = current;
      }
    }
  }

  const nodePath: Coordinates[] = [];
  let step: string | null = endId;
  while (step) {
    nodePath.unshift(ROAD_NODES[step].coords);
    step = prev[step];
  }

  const waypoints: Coordinates[] = [from, ...nodePath, to];
  let distanceMeters = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    distanceMeters += haversineMeters(waypoints[i], waypoints[i + 1]);
  }

  return { waypoints, distanceMeters: Math.max(100, Math.round(distanceMeters)) };
}
