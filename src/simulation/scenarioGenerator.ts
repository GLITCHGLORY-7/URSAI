import { CHENNAI_LOCATIONS } from "@/data/chennai";
import type {
  IncidentCategory,
  ScenarioConfig,
  SeverityLevel,
  TrafficCondition,
  WeatherCondition,
} from "@/types/ursai";

/**
 * Mulberry32 deterministic PRNG for reproducible scenario generation.
 */
export function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CATEGORIES: IncidentCategory[] = [
  "ROAD_ACCIDENT",
  "BUILDING_FIRE",
  "URBAN_FLOOD",
  "ROAD_BLOCKAGE",
  "ELECTRICAL_INCIDENT",
  "WATER_FAILURE",
  "HAZARDOUS_ENV",
  "MAJOR_DISASTER",
];

const SEVERITIES: SeverityLevel[] = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];
const WEATHERS: WeatherCondition[] = ["CLEAR", "OVERCAST", "HEAVY_RAIN", "CYCLONE_ALERT"];
const TRAFFIC: TrafficCondition[] = ["NORMAL", "MODERATE", "HEAVY"];

export function generateSeededScenario(seed: number): ScenarioConfig {
  const rng = createSeededRng(seed);
  const category = CATEGORIES[Math.floor(rng() * CATEGORIES.length)];
  const location = CHENNAI_LOCATIONS[Math.floor(rng() * CHENNAI_LOCATIONS.length)];
  const severity = SEVERITIES[Math.floor(rng() * SEVERITIES.length)];
  const weather = WEATHERS[Math.floor(rng() * WEATHERS.length)];
  const trafficCondition = TRAFFIC[Math.floor(rng() * TRAFFIC.length)];

  return {
    seed,
    category,
    locationName: location.name,
    coordinates: { ...location.coordinates },
    severity,
    affectedPeople: Math.floor(rng() * 14) + 1,
    weather,
    trafficCondition,
    ambulanceAvailabilityPct: 100,
    hospitalCapacityPct: 100,
    simultaneousCount: 1,
  };
}
