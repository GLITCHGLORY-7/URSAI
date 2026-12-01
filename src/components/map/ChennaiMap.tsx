"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { ChevronDown, ChevronUp, Compass, Layers } from "lucide-react";
import { DEPARTMENT_REGISTRY } from "@/departments/registry";
import {
  buildBadgeMarkerHtml,
  DEPARTMENT_SVG_ICONS,
  getDepartmentSvg,
  getInfrastructureSvg,
  INCIDENT_ALERT_SVG,
} from "@/components/map/mapIcons";
import type { DepartmentId, DigitalTwinState } from "@/types/ursai";

interface ChennaiMapProps {
  state: DigitalTwinState;
  selectedIncidentId: string | null;
  onSelectIncident: (id: string) => void;
}

const SEVERITY_COLORS: Record<string, string> = {
  CRITICAL: "#DC2626",
  HIGH: "#D97706",
  MEDIUM: "#2563EB",
  LOW: "#0D9488",
};

const DEPT_COLORS: Record<string, string> = {
  EMS: "#DC2626",
  POLICE: "#2563EB",
  FIRE_RESCUE: "#D97706",
  TRAFFIC: "#0D9488",
  HOSPITAL: "#16A34A",
  DISASTER_MANAGEMENT: "#7C3AED",
  PUBLIC_WORKS: "#F97316",
  ELECTRICITY: "#CA8A04",
  WATER_SEWERAGE: "#0284C7",
  WEATHER_ENV: "#0369A1",
  EMERGENCY_COMMS: "#4F46E5",
  CITY_ADMIN: "#1E293B",
};

const LEGEND_ITEMS: Array<{ id: DepartmentId; label: string }> = [
  { id: "EMS", label: "EMS" },
  { id: "POLICE", label: "Police" },
  { id: "FIRE_RESCUE", label: "Fire" },
  { id: "HOSPITAL", label: "Hospital" },
  { id: "TRAFFIC", label: "Traffic" },
  { id: "DISASTER_MANAGEMENT", label: "Disaster" },
  { id: "PUBLIC_WORKS", label: "Public Works" },
  { id: "ELECTRICITY", label: "Electricity" },
  { id: "WATER_SEWERAGE", label: "Water" },
  { id: "WEATHER_ENV", label: "Weather" },
  { id: "EMERGENCY_COMMS", label: "Comms" },
  { id: "CITY_ADMIN", label: "Command" },
];

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export default function ChennaiMap({
  state,
  selectedIncidentId,
  onSelectIncident,
}: ChennaiMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const [showTraffic, setShowTraffic] = useState(true);
  const [showHospitals, setShowHospitals] = useState(true);
  const [showInfra, setShowInfra] = useState(true);
  const [showRoutes, setShowRoutes] = useState(true);
  const [showStandbyFleet, setShowStandbyFleet] = useState(false);
  const [legendExpanded, setLegendExpanded] = useState(true);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [state.center.lat, state.center.lng],
      zoom: 12,
      zoomControl: true,
    });

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, [state.center.lat, state.center.lng]);

  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    // 1. Traffic Zones
    if (showTraffic) {
      for (const tz of state.trafficZones) {
        const color = tz.greenCorridorActive
          ? "#16A34A"
          : tz.condition === "HEAVY" || tz.condition === "BLOCKED"
          ? "#DC2626"
          : tz.condition === "MODERATE"
          ? "#D97706"
          : "#60A5FA";
        L.circle([tz.coordinates.lat, tz.coordinates.lng], {
          radius: tz.radiusMeters,
          color,
          weight: tz.greenCorridorActive ? 2 : 1,
          fillColor: color,
          fillOpacity: tz.greenCorridorActive ? 0.14 : 0.08,
        })
          .bindPopup(
            `<div style="font-size:12px;color:#172033;">
              <strong>Traffic Management</strong><br/>
              Zone: ${escapeHtml(tz.area)}<br/>
              Condition: ${escapeHtml(tz.condition)}
              ${tz.greenCorridorActive ? "<br/><em>Simulated Green Corridor Active</em>" : ""}
            </div>`
          )
          .addTo(group);
      }
    }

    // 2. Fixed Hospitals (Hospital Building SVG)
    if (showHospitals) {
      const hospAgent = state.agents.HOSPITAL;
      for (const h of state.hospitals) {
        const ring = h.status === "UNAVAILABLE" ? "#64748B" : "#16A34A";
        const icon = L.divIcon({
          className: "ursai-svg-marker",
          html: buildBadgeMarkerHtml(DEPARTMENT_SVG_ICONS.HOSPITAL, {
            ringColor: ring,
            size: 34,
          }),
          iconSize: [34, 34],
          iconAnchor: [17, 17],
        });
        const infoHtml = `<div style="font-size:12px;line-height:1.45;color:#172033;min-width:190px;">
          <div style="font-weight:700;color:#16A34A;">Hospital &amp; Medical Network</div>
          <div><strong>Resource:</strong> ${escapeHtml(h.name)}</div>
          <div><strong>Agent Status:</strong> ${escapeHtml(hospAgent.status)}</div>
          <div><strong>Assigned Incident:</strong> ${
            h.assignedIncidentIds.length > 0 ? escapeHtml(h.assignedIncidentIds.join(", ")) : "None"
          }</div>
          <div><strong>Availability:</strong> ${h.availableBeds}/${h.totalBeds} beds · ${
          h.availableIcuBeds
        }/${h.icuBeds} ICU</div>
          <div><strong>Readiness:</strong> ${escapeHtml(h.status)}</div>
        </div>`;

        L.marker([h.coordinates.lat, h.coordinates.lng], {
          icon,
          alt: `Hospital: ${h.name}`,
        })
          .bindTooltip(infoHtml, { direction: "top", opacity: 0.96 })
          .bindPopup(infoHtml)
          .addTo(group);
      }
    }

    // 3. Fixed Infrastructure & Command Center (Power, Water, Comms, City Admin)
    if (showInfra) {
      for (const inf of state.infrastructure) {
        const deptId: DepartmentId =
          inf.type === "POWER_SUBSTATION"
            ? "ELECTRICITY"
            : inf.type === "WATER_PUMP"
            ? "WATER_SEWERAGE"
            : inf.type === "COMMS_TOWER"
            ? "EMERGENCY_COMMS"
            : "TRAFFIC";
        const agent = state.agents[deptId];
        const icon = L.divIcon({
          className: "ursai-svg-marker",
          html: buildBadgeMarkerHtml(getInfrastructureSvg(inf.type), {
            ringColor: inf.status === "OPERATIONAL" ? DEPT_COLORS[deptId] : "#DC2626",
            size: 32,
          }),
          iconSize: [32, 32],
          iconAnchor: [16, 16],
        });
        const infoHtml = `<div style="font-size:12px;line-height:1.45;color:#172033;min-width:185px;">
          <div style="font-weight:700;color:${DEPT_COLORS[deptId]};">${escapeHtml(
          DEPARTMENT_REGISTRY[deptId].name
        )}</div>
          <div><strong>Facility:</strong> ${escapeHtml(inf.name)}</div>
          <div><strong>Agent Status:</strong> ${escapeHtml(agent.status)}</div>
          <div><strong>Assigned Incident:</strong> ${escapeHtml(
            agent.assignedIncidentId ?? "None"
          )}</div>
          <div><strong>Task:</strong> ${escapeHtml(agent.currentTask ?? "Monitoring")}</div>
          <div><strong>Availability:</strong> ${escapeHtml(inf.status)} (${inf.loadPct}% load)</div>
        </div>`;

        L.marker([inf.coordinates.lat, inf.coordinates.lng], {
          icon,
          alt: `${DEPARTMENT_REGISTRY[deptId].name}: ${inf.name}`,
        })
          .bindTooltip(infoHtml, { direction: "top", opacity: 0.96 })
          .bindPopup(infoHtml)
          .addTo(group);
      }

      // City Administration Command Center at Chennai Center
      const adminAgent = state.agents.CITY_ADMIN;
      const adminIcon = L.divIcon({
        className: "ursai-svg-marker",
        html: buildBadgeMarkerHtml(DEPARTMENT_SVG_ICONS.CITY_ADMIN, {
          ringColor: "#1E293B",
          size: 34,
        }),
        iconSize: [34, 34],
        iconAnchor: [17, 17],
      });
      const adminHtml = `<div style="font-size:12px;line-height:1.45;color:#172033;min-width:185px;">
        <div style="font-weight:700;color:#1E293B;">City Administration &amp; Command</div>
        <div><strong>Facility:</strong> GCC Command Operations Center</div>
        <div><strong>Agent Status:</strong> ${escapeHtml(adminAgent.status)}</div>
        <div><strong>Assigned Incident:</strong> ${escapeHtml(
          adminAgent.assignedIncidentId ?? "City-Wide Oversight"
        )}</div>
        <div><strong>Task:</strong> ${escapeHtml(
          adminAgent.currentTask ?? "Executive monitoring"
        )}</div>
      </div>`;
      L.marker([state.center.lat, state.center.lng], {
        icon: adminIcon,
        alt: "City Administration Command Center",
      })
        .bindTooltip(adminHtml, { direction: "top", opacity: 0.96 })
        .bindPopup(adminHtml)
        .addTo(group);
    }

    // 4. Optional Standby Fleet Markers
    if (showStandbyFleet) {
      for (const res of state.resources) {
        if (!res.available || res.speedKmh === 0) continue;
        const agent = state.agents[res.departmentId];
        const icon = L.divIcon({
          className: "ursai-svg-marker",
          html: buildBadgeMarkerHtml(getDepartmentSvg(res.departmentId), {
            ringColor: "#94A3B8",
            size: 30,
          }),
          iconSize: [30, 30],
          iconAnchor: [15, 15],
        });
        const infoHtml = `<div style="font-size:12px;line-height:1.45;color:#172033;min-width:180px;">
          <div style="font-weight:700;color:${DEPT_COLORS[res.departmentId]};">${escapeHtml(
          DEPARTMENT_REGISTRY[res.departmentId].name
        )}</div>
          <div><strong>Resource:</strong> ${escapeHtml(res.name)} (${escapeHtml(res.id)})</div>
          <div><strong>Agent Status:</strong> ${escapeHtml(agent.status)}</div>
          <div><strong>Availability:</strong> AVAILABLE (Standby)</div>
        </div>`;

        L.marker([res.currentLocation.lat, res.currentLocation.lng], {
          icon,
          alt: `${res.name} (Standby)`,
        })
          .bindTooltip(infoHtml, { direction: "top", opacity: 0.96 })
          .bindPopup(infoHtml)
          .addTo(group);
      }
    }

    // 5. Dynamic Routes & Moving Vehicle SVG Markers
    if (showRoutes) {
      for (const v of state.vehicles) {
        const routeColor = v.route.greenCorridor
          ? "#16A34A"
          : DEPT_COLORS[v.departmentId] ?? "#2563EB";
        const latlngs = v.route.waypoints.map((w) => [w.lat, w.lng] as [number, number]);
        L.polyline(latlngs, {
          color: routeColor,
          weight: v.route.greenCorridor ? 4 : 3,
          opacity: 0.85,
          dashArray: v.route.source === "FALLBACK_DIRECT" ? "6 6" : undefined,
        }).addTo(group);

        const res = state.resources.find((r) => r.id === v.resourceId);
        const agent = state.agents[v.departmentId];
        const deptName = DEPARTMENT_REGISTRY[v.departmentId].name;

        const vIcon = L.divIcon({
          className: "ursai-svg-marker",
          html: buildBadgeMarkerHtml(getDepartmentSvg(v.departmentId), {
            ringColor: routeColor,
            size: 36,
            pulse: true,
          }),
          iconSize: [36, 36],
          iconAnchor: [18, 18],
        });

        const etaText =
          v.etaSeconds > 0 ? `${Math.max(1, Math.round(v.etaSeconds / 60))} min` : "On Scene";
        const infoHtml = `<div style="font-size:12px;line-height:1.45;color:#172033;min-width:200px;">
          <div style="font-weight:700;color:${routeColor};">${escapeHtml(deptName)}</div>
          <div><strong>Resource:</strong> ${escapeHtml(res?.name ?? v.resourceId)} (${escapeHtml(
          v.resourceId
        )})</div>
          <div><strong>Agent Status:</strong> ${escapeHtml(agent.status)} (${escapeHtml(
          v.phase
        )})</div>
          <div><strong>Assigned Incident:</strong> ${escapeHtml(v.incidentId)}</div>
          <div><strong>Current Task:</strong> ${escapeHtml(
            agent.currentTask ?? res?.currentTask ?? "En route"
          )}</div>
          <div><strong>Availability:</strong> ${
            res?.available ? "AVAILABLE" : "ASSIGNED"
          }</div>
          <div><strong>ETA:</strong> ${escapeHtml(etaText)} (${escapeHtml(
          v.route.source
        )})</div>
        </div>`;

        L.marker([v.currentPosition.lat, v.currentPosition.lng], {
          icon: vIcon,
          alt: `${deptName} vehicle ${v.resourceId}`,
        })
          .bindTooltip(infoHtml, { direction: "top", opacity: 0.96 })
          .bindPopup(infoHtml)
          .addTo(group);
      }
    }

    // 6. Incidents (SVG Warning Beacon)
    for (const inc of state.incidents) {
      const color =
        inc.status === "RESOLVED" ? "#64748B" : SEVERITY_COLORS[inc.severity] ?? "#DC2626";
      const isSelected = inc.id === selectedIncidentId;
      const iIcon = L.divIcon({
        className: "ursai-svg-marker",
        html: buildBadgeMarkerHtml(INCIDENT_ALERT_SVG(color), {
          ringColor: color,
          size: isSelected ? 40 : 34,
          pulse: inc.status !== "RESOLVED",
        }),
        iconSize: [isSelected ? 40 : 34, isSelected ? 40 : 34],
        iconAnchor: [isSelected ? 20 : 17, isSelected ? 20 : 17],
      });

      const incHtml = `<div style="font-size:12px;line-height:1.45;color:#172033;min-width:200px;">
        <div style="font-weight:700;color:${color};">${escapeHtml(inc.id)} · ${escapeHtml(
        inc.severity
      )}</div>
        <div><strong>Incident:</strong> ${escapeHtml(inc.title)}</div>
        <div><strong>Status:</strong> ${escapeHtml(inc.status)}</div>
        <div><strong>Departments:</strong> ${escapeHtml(
          inc.assignedDepartments.join(", ") || "Pending"
        )}</div>
      </div>`;

      const marker = L.marker([inc.coordinates.lat, inc.coordinates.lng], {
        icon: iIcon,
        alt: `Incident ${inc.id}: ${inc.title}`,
      })
        .bindTooltip(incHtml, { direction: "top", opacity: 0.96 })
        .bindPopup(incHtml)
        .addTo(group);

      marker.on("click", () => onSelectIncident(inc.id));
    }
  }, [
    state,
    selectedIncidentId,
    onSelectIncident,
    showTraffic,
    showHospitals,
    showInfra,
    showRoutes,
    showStandbyFleet,
  ]);

  const handleRecenter = () => {
    mapRef.current?.setView([state.center.lat, state.center.lng], 12);
  };

  return (
    <div className="relative h-full w-full min-h-[380px] rounded-xl overflow-hidden border border-[#E5EAF1] bg-[#FFFFFF] shadow-sm">
      <div
        ref={containerRef}
        role="region"
        aria-label="Interactive Chennai Digital Twin Emergency Map"
        className="h-full w-full"
      />

      {/* Floating White Map Layer Controls */}
      <div className="absolute top-3 right-3 z-[400] bg-[#FFFFFF]/95 backdrop-blur-sm border border-[#E5EAF1] rounded-xl shadow-md p-2.5 space-y-2 text-xs text-[#172033]">
        <div className="flex items-center justify-between gap-3 border-b border-[#E5EAF1] pb-1.5">
          <span className="font-semibold flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-[#64748B]">
            <Layers className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
            Map Layers
          </span>
          <button
            type="button"
            onClick={handleRecenter}
            aria-label="Recenter map on Chennai"
            className="p-1 rounded-md hover:bg-[#F7F9FC] text-[#2563EB]"
            title="Recenter Chennai"
          >
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
        <div className="space-y-1 text-[11px]">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showTraffic}
              onChange={() => setShowTraffic((v) => !v)}
              className="accent-[#2563EB]"
            />
            Traffic Zones
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showHospitals}
              onChange={() => setShowHospitals((v) => !v)}
              className="accent-[#16A34A]"
            />
            Hospitals
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showInfra}
              onChange={() => setShowInfra((v) => !v)}
              className="accent-[#4F46E5]"
            />
            Facilities &amp; Command
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showRoutes}
              onChange={() => setShowRoutes((v) => !v)}
              className="accent-[#0D9488]"
            />
            Active Routes &amp; Units
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showStandbyFleet}
              onChange={() => setShowStandbyFleet((v) => !v)}
              className="accent-[#64748B]"
            />
            Standby Fleet
          </label>
        </div>
      </div>

      {/* Collapsible Visual SVG Legend */}
      <div className="absolute bottom-3 left-3 z-[400] max-w-[300px] bg-[#FFFFFF]/95 backdrop-blur-sm border border-[#E5EAF1] rounded-xl shadow-md text-[11px] text-[#172033]">
        <button
          type="button"
          onClick={() => setLegendExpanded((v) => !v)}
          aria-expanded={legendExpanded}
          aria-label="Toggle map legend"
          className="w-full flex items-center justify-between gap-2 px-3 py-1.5 font-semibold text-[#64748B] hover:text-[#172033]"
        >
          <span>Visual Legend (12 Roles)</span>
          {legendExpanded ? (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>

        {legendExpanded && (
          <div className="px-3 pb-2.5 pt-1 border-t border-[#E5EAF1] grid grid-cols-3 gap-x-2.5 gap-y-1.5">
            {LEGEND_ITEMS.map((item) => (
              <div key={item.id} className="flex items-center gap-1.5 truncate">
                <span
                  className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#E5EAF1] bg-[#FFFFFF]"
                  dangerouslySetInnerHTML={{ __html: DEPARTMENT_SVG_ICONS[item.id] }}
                />
                <span className="truncate text-[10px] font-medium text-[#172033]">
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
