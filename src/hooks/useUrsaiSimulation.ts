"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  SwarmCoordinator,
  createInitialTwinState,
} from "@/coordination/swarmCoordinator";
import { CHENNAI_LOCATIONS, randomizeCityConditions } from "@/data/chennai";
import type { GeminiRecommendation } from "@/decision-engine/decisionEngine";
import type {
  Coordinates,
  DigitalTwinState,
  IncidentCategory,
  SeverityLevel,
  WeatherCondition,
} from "@/types/ursai";

const STORAGE_KEY = "ursai_evaluations_v1";

export function useUrsaiSimulation() {
  const [coordinator] = useState(() => new SwarmCoordinator(createInitialTwinState()));
  const coordinatorRef = useRef<SwarmCoordinator>(coordinator);

  const [state, setState] = useState<DigitalTwinState>(() => ({
    ...coordinator.state,
  }));
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null);
  const [isDispatching, setIsDispatching] = useState(false);

  const sync = useCallback(() => {
    const coord = coordinatorRef.current;
    if (!coord) return;
    setState({
      ...coord.state,
      incidents: [...coord.state.incidents],
      vehicles: [...coord.state.vehicles],
      resources: [...coord.state.resources],
      hospitals: [...coord.state.hospitals],
      trafficZones: [...coord.state.trafficZones],
      infrastructure: [...coord.state.infrastructure],
      conflicts: [...coord.state.conflicts],
      events: [...coord.state.events],
      evaluations: [...coord.state.evaluations],
      agents: { ...coord.state.agents },
      plans: { ...coord.state.plans },
    });
  }, []);

  // Load persisted evaluations on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && coordinatorRef.current) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          coordinatorRef.current.state.evaluations = parsed;
          sync();
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, [sync]);

  // Persist evaluations whenever they change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.evaluations.slice(0, 50)));
    } catch {
      // Ignore storage errors
    }
  }, [state.evaluations]);

  // Single simulation loop
  useEffect(() => {
    const interval = setInterval(() => {
      const coord = coordinatorRef.current;
      if (!coord || coord.state.simulationPaused) return;
      if (
        coord.state.incidents.some((i) => i.status !== "RESOLVED") ||
        coord.state.vehicles.length > 0
      ) {
        coord.stepSimulation(10);
        sync();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [sync]);

  const dispatchIncident = useCallback(
    async (input: {
      category: IncidentCategory;
      locationName: string;
      coordinates: Coordinates;
      severity: SeverityLevel;
      affectedPeople?: number;
    }) => {
      const coord = coordinatorRef.current;
      if (!coord) return;
      setIsDispatching(true);

      let aiRecommendation: GeminiRecommendation | null = null;
      let aiModel: string | undefined;
      let aiFallbackUsed = true;

      if (!coord.state.chaosFlags.forceAiFailure) {
        try {
          const res = await fetch("/api/ai/analyze", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              category: input.category,
              locationName: input.locationName,
              severity: input.severity,
              affectedPeople: input.affectedPeople ?? 3,
              weather: coord.state.weather,
              trafficCondition: coord.getDominantTrafficCondition(),
            }),
          });
          const data = await res.json();
          if (data.ok && data.recommendation) {
            aiRecommendation = data.recommendation;
            aiModel = data.model;
            aiFallbackUsed = false;
          }
        } catch {
          aiFallbackUsed = true;
        }
      }

      const inc = await coord.dispatchIncident({
        ...input,
        aiRecommendation,
        aiModel,
        aiFallbackUsed,
      });
      setSelectedIncidentId(inc.id);
      setIsDispatching(false);
      sync();
      return inc;
    },
    [sync]
  );

  const launchDemoScenario = useCallback(
    async (type: "ROAD_ACCIDENT" | "BUILDING_FIRE" | "URBAN_FLOOD" | "MULTI_INCIDENT") => {
      const coord = coordinatorRef.current;
      if (coord) {
        randomizeCityConditions(coord.state.hospitals, coord.state.trafficZones);
      }

      const pickRandomLocation = (excludeIndices: number[] = []) => {
        const pool = CHENNAI_LOCATIONS.map((loc, idx) => ({ loc, idx })).filter(
          (item) => !excludeIndices.includes(item.idx)
        );
        const chosen = pool[Math.floor(Math.random() * pool.length)] ?? {
          loc: CHENNAI_LOCATIONS[0],
          idx: 0,
        };
        const jitterLat = (Math.random() - 0.5) * 0.006;
        const jitterLng = (Math.random() - 0.5) * 0.006;
        return {
          idx: chosen.idx,
          name: chosen.loc.name,
          coordinates: {
            lat: Number((chosen.loc.coordinates.lat + jitterLat).toFixed(5)),
            lng: Number((chosen.loc.coordinates.lng + jitterLng).toFixed(5)),
          },
        };
      };

      const severities: SeverityLevel[] = ["MEDIUM", "HIGH", "CRITICAL"];
      const randomSeverity = () =>
        severities[Math.floor(Math.random() * severities.length)];

      if (type === "MULTI_INCIDENT") {
        const used: number[] = [];
        const categories: IncidentCategory[] = [
          "ROAD_ACCIDENT",
          "BUILDING_FIRE",
          "URBAN_FLOOD",
          "ELECTRICAL_INCIDENT",
        ];
        for (const cat of categories) {
          const loc = pickRandomLocation(used);
          used.push(loc.idx);
          await dispatchIncident({
            category: cat,
            locationName: loc.name,
            coordinates: loc.coordinates,
            severity: randomSeverity(),
            affectedPeople: Math.floor(Math.random() * 12) + 1,
          });
        }
        return;
      }

      const loc = pickRandomLocation();
      await dispatchIncident({
        category: type,
        locationName: loc.name,
        coordinates: loc.coordinates,
        severity: randomSeverity(),
        affectedPeople:
          type === "URBAN_FLOOD"
            ? Math.floor(Math.random() * 15) + 5
            : Math.floor(Math.random() * 7) + 1,
      });
    },
    [dispatchIncident]
  );

  const resolveIncident = useCallback(
    (incidentId: string) => {
      coordinatorRef.current?.resolveIncident(incidentId);
      sync();
    },
    [sync]
  );

  const togglePause = useCallback(() => {
    const coord = coordinatorRef.current;
    if (!coord) return;
    coord.state.simulationPaused = !coord.state.simulationPaused;
    sync();
  }, [sync]);

  const setSpeed = useCallback(
    (speed: number) => {
      const coord = coordinatorRef.current;
      if (!coord) return;
      coord.state.simulationSpeed = speed;
      sync();
    },
    [sync]
  );

  const setWeather = useCallback(
    (weather: WeatherCondition) => {
      const coord = coordinatorRef.current;
      if (!coord) return;
      coord.state.weather = weather;
      sync();
    },
    [sync]
  );

  const toggleChaosFlag = useCallback(
    (flag: "forceAiFailure" | "forceRoutingFailure" | "disableHospitals") => {
      const coord = coordinatorRef.current;
      if (!coord) return;
      coord.state.chaosFlags[flag] = !coord.state.chaosFlags[flag];
      if (flag === "disableHospitals") {
        const disabled = coord.state.chaosFlags.disableHospitals;
        coord.state.hospitals.forEach((h) => {
          h.status = disabled ? "UNAVAILABLE" : "READY";
        });
      }
      sync();
    },
    [sync]
  );

  const resetSimulation = useCallback(() => {
    coordinatorRef.current?.reset();
    setSelectedIncidentId(null);
    sync();
  }, [sync]);

  const clearPersistedEvaluations = useCallback(() => {
    if (coordinatorRef.current) {
      coordinatorRef.current.state.evaluations = [];
    }
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    sync();
  }, [sync]);

  return {
    state,
    selectedIncidentId,
    setSelectedIncidentId,
    isDispatching,
    dispatchIncident,
    launchDemoScenario,
    resolveIncident,
    togglePause,
    setSpeed,
    setWeather,
    toggleChaosFlag,
    resetSimulation,
    clearPersistedEvaluations,
  };
}
