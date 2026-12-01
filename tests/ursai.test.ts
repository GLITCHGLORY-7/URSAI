import assert from "node:assert/strict";
import test from "node:test";
import { SwarmCoordinator, createInitialTwinState } from "../src/coordination/swarmCoordinator";
import { CHENNAI_LOCATIONS } from "../src/data/chennai";
import { ALL_DEPARTMENT_IDS } from "../src/departments/registry";
import { generateSeededScenario } from "../src/simulation/scenarioGenerator";
import { runStressAndRepeatabilitySuite } from "../src/simulation/stressTester";
import { runWhatIfComparison } from "../src/simulation/whatIfEngine";

test("TEST 1: Road Accident activates EMS, Police, Traffic, Hospital & resolves cleanly", async () => {
  const coord = new SwarmCoordinator(createInitialTwinState());
  coord.state.chaosFlags.forceRoutingFailure = true; // deterministic offline route for unit test
  const inc = await coord.dispatchIncident({
    category: "ROAD_ACCIDENT",
    locationName: CHENNAI_LOCATIONS[0].name,
    coordinates: CHENNAI_LOCATIONS[0].coordinates,
    severity: "HIGH",
    affectedPeople: 3,
    aiFallbackUsed: true,
  });

  assert.equal(inc.status, "DISPATCHED");
  assert.ok(inc.assignedDepartments.includes("EMS"));
  assert.ok(inc.assignedDepartments.includes("POLICE"));
  assert.ok(inc.assignedDepartments.includes("TRAFFIC"));
  assert.ok(inc.assignedDepartments.includes("HOSPITAL"));
  assert.ok(inc.targetHospitalId);
  assert.ok(coord.state.vehicles.length >= 3);

  let sawToHospital = false;
  for (let i = 0; i < 160; i++) {
    coord.stepSimulation(15);
    if (coord.state.vehicles.some((v) => v.departmentId === "EMS" && v.phase === "TO_HOSPITAL")) {
      sawToHospital = true;
    }
  }
  assert.ok(sawToHospital, "EMS ambulance should transition to TO_HOSPITAL after reaching scene");
  assert.equal(inc.status, "RESOLVED");
  assert.equal(coord.state.vehicles.length, 0);
});

test("TEST 2: Building Fire activates Fire & Rescue, EMS, Police, Hospital & Electricity", () => {
  const coord = new SwarmCoordinator(createInitialTwinState());
  const inc = coord.dispatchIncidentSync({
    category: "BUILDING_FIRE",
    locationName: CHENNAI_LOCATIONS[1].name,
    coordinates: CHENNAI_LOCATIONS[1].coordinates,
    severity: "CRITICAL",
    affectedPeople: 8,
  });

  assert.ok(inc.assignedDepartments.includes("FIRE_RESCUE"));
  assert.ok(inc.assignedDepartments.includes("EMS"));
  assert.ok(inc.assignedDepartments.includes("POLICE"));
  assert.ok(inc.assignedDepartments.includes("HOSPITAL"));
  assert.ok(inc.assignedDepartments.includes("ELECTRICITY"));
});

test("TEST 3: Urban Flood activates Disaster Mgmt, Water, Public Works, Weather & Traffic", () => {
  const coord = new SwarmCoordinator(createInitialTwinState());
  const inc = coord.dispatchIncidentSync({
    category: "URBAN_FLOOD",
    locationName: CHENNAI_LOCATIONS[2].name,
    coordinates: CHENNAI_LOCATIONS[2].coordinates,
    severity: "HIGH",
    affectedPeople: 12,
  });

  for (const dept of [
    "DISASTER_MANAGEMENT",
    "WATER_SEWERAGE",
    "PUBLIC_WORKS",
    "WEATHER_ENV",
    "TRAFFIC",
  ] as const) {
    assert.ok(inc.assignedDepartments.includes(dept), `Expected ${dept} to be activated`);
  }
});

test("TEST 4 & 5: Multi-incident resource conflict detection & no duplicate resource assignment", () => {
  const coord = new SwarmCoordinator(createInitialTwinState());
  const inc1 = coord.dispatchIncidentSync({
    category: "ROAD_ACCIDENT",
    locationName: CHENNAI_LOCATIONS[0].name,
    coordinates: CHENNAI_LOCATIONS[0].coordinates,
    severity: "HIGH",
    affectedPeople: 2,
  });
  const inc2 = coord.dispatchIncidentSync({
    category: "ROAD_ACCIDENT",
    locationName: CHENNAI_LOCATIONS[1].name,
    coordinates: CHENNAI_LOCATIONS[1].coordinates,
    severity: "HIGH",
    affectedPeople: 2,
  });
  const inc3 = coord.dispatchIncidentSync({
    category: "ROAD_ACCIDENT",
    locationName: CHENNAI_LOCATIONS[2].name,
    coordinates: CHENNAI_LOCATIONS[2].coordinates,
    severity: "MEDIUM",
    affectedPeople: 1,
  });

  // 3rd road accident should trigger Police/Traffic conflict since only 2 units exist for each
  assert.ok(coord.state.conflicts.length > 0, "Expected resource conflict to be recorded");

  const allAssigned = [
    ...inc1.assignedResourceIds,
    ...inc2.assignedResourceIds,
    ...inc3.assignedResourceIds,
  ];
  assert.equal(
    new Set(allAssigned).size,
    allAssigned.length,
    "No resource may be assigned to multiple active incidents simultaneously"
  );
});

test("TEST 6 & 7: AI Failure & OSRM Routing Failure trigger graceful deterministic fallbacks", async () => {
  const coord = new SwarmCoordinator(createInitialTwinState());
  coord.state.chaosFlags.forceAiFailure = true;
  coord.state.chaosFlags.forceRoutingFailure = true;

  const inc = await coord.dispatchIncident({
    category: "ROAD_ACCIDENT",
    locationName: CHENNAI_LOCATIONS[3].name,
    coordinates: CHENNAI_LOCATIONS[3].coordinates,
    severity: "HIGH",
  });

  assert.equal(coord.state.aiStatus, "DEGRADED");
  assert.equal(coord.state.routingStatus, "DEGRADED_FALLBACK");
  assert.equal(coord.state.plans[inc.id].fallbackUsed, true);
  assert.ok(coord.state.vehicles.every((v) => v.route.source === "FALLBACK_DIRECT"));
});

test("TEST 8: Reset clears incidents, releases resources, and resets all 12 agents", () => {
  const coord = new SwarmCoordinator(createInitialTwinState());
  coord.dispatchIncidentSync({
    category: "BUILDING_FIRE",
    locationName: CHENNAI_LOCATIONS[1].name,
    coordinates: CHENNAI_LOCATIONS[1].coordinates,
    severity: "CRITICAL",
  });
  coord.reset();

  assert.equal(coord.state.incidents.length, 0);
  assert.equal(coord.state.vehicles.length, 0);
  assert.ok(coord.state.resources.every((r) => r.available && r.assignedIncidentId === null));
  for (const deptId of ALL_DEPARTMENT_IDS) {
    assert.equal(coord.state.agents[deptId].status, "AVAILABLE");
  }
});

test("TEST 9 & 10: 10-cycle Stress & Repeatability + All 12 Departments + What-If & Seeded Generator", () => {
  assert.equal(ALL_DEPARTMENT_IDS.length, 12);
  const stress = runStressAndRepeatabilitySuite({
    simultaneousIncidents: 5,
    cycles: 10,
    forceChaos: true,
  });
  assert.equal(stress.repeatabilityCyclesPassed, 10);
  assert.equal(stress.errorCount, 0);

  const s1 = generateSeededScenario(123);
  const s2 = generateSeededScenario(123);
  assert.deepEqual(s1, s2);

  const whatIf = runWhatIfComparison("HOSPITAL_OFFLINE");
  assert.ok(whatIf.bottlenecksDetected.length > 0);
});
