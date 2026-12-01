import type { DepartmentId, InfrastructureNode } from "@/types/ursai";

/**
 * Lightweight, retina-crisp, transparent-background SVG illustrations
 * for all 12 URSAI department roles, mobile vehicles, and fixed facilities.
 * No text abbreviations or emojis are used inside markers.
 */

export const DEPARTMENT_SVG_ICONS: Record<DepartmentId, string> = {
  // 1. EMS — Top-down Ambulance with red stripe & red/blue lightbar
  EMS: `<svg viewBox="0 0 32 32" width="24" height="24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect x="8" y="3" width="16" height="26" rx="5" fill="#F8FAFC" stroke="#1E293B" stroke-width="1.4"/>
    <path d="M10 8.5C10 7.1 11.1 6 12.5 6H19.5C20.9 6 22 7.1 22 8.5V11H10V8.5Z" fill="#334155"/>
    <rect x="14.7" y="3.3" width="1.1" height="2.7" fill="#DC2626"/>
    <rect x="16.2" y="3.3" width="1.1" height="2.7" fill="#DC2626"/>
    <rect x="11" y="13.2" width="3.5" height="2" rx="0.5" fill="#2563EB"/>
    <rect x="14.5" y="13.2" width="3" height="2" fill="#DC2626"/>
    <rect x="17.5" y="13.2" width="3.5" height="2" rx="0.5" fill="#2563EB"/>
    <path d="M16 18.5V24.5M13 21.5H19" stroke="#DC2626" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`,

  // 2. Police — Top-down Navy Patrol Car with red/blue roof lightbar
  POLICE: `<svg viewBox="0 0 32 32" width="24" height="24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect x="9" y="3" width="14" height="26" rx="5.5" fill="#0F172A" stroke="#334155" stroke-width="1.3"/>
    <path d="M11 9C11 7.8 12 7 13.2 7H18.8C20 7 21 7.8 21 9V12H11V9Z" fill="#93C5FD"/>
    <path d="M11.5 21H20.5V23.5C20.5 24.3 19.8 25 19 25H13C12.2 25 11.5 24.3 11.5 23.5V21Z" fill="#93C5FD"/>
    <rect x="11" y="14.8" width="4" height="2.4" rx="0.6" fill="#DC2626"/>
    <rect x="15" y="14.8" width="2" height="2.4" fill="#F8FAFC"/>
    <rect x="17" y="14.8" width="4" height="2.4" rx="0.6" fill="#2563EB"/>
  </svg>`,

  // 3. Fire & Rescue — Top-down Red Fire Engine with roof ladder
  FIRE_RESCUE: `<svg viewBox="0 0 32 32" width="24" height="24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect x="8.5" y="2.5" width="15" height="27" rx="3.5" fill="#DC2626" stroke="#7F1D1D" stroke-width="1.3"/>
    <rect x="10.5" y="5.5" width="11" height="3.2" rx="1" fill="#334155"/>
    <rect x="15" y="2.8" width="2" height="2.5" fill="#F8FAFC"/>
    <rect x="12" y="12.5" width="8" height="14.5" rx="1" fill="#B91C1C"/>
    <path d="M13.5 13V26.5M18.5 13V26.5M13.5 15.5H18.5M13.5 18.5H18.5M13.5 21.5H18.5M13.5 24.5H18.5" stroke="#E2E8F0" stroke-width="1.2" stroke-linecap="round"/>
  </svg>`,

  // 4. Traffic Management — 3-Light Traffic Signal
  TRAFFIC: `<svg viewBox="0 0 32 32" width="24" height="24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect x="10" y="3" width="12" height="24" rx="3" fill="#1E293B" stroke="#0F172A" stroke-width="1.2"/>
    <rect x="14.5" y="27" width="3" height="3" fill="#475569"/>
    <circle cx="16" cy="8.2" r="2.7" fill="#EF4444"/>
    <circle cx="16" cy="15" r="2.7" fill="#F59E0B"/>
    <circle cx="16" cy="21.8" r="2.7" fill="#22C55E"/>
  </svg>`,

  // 5. Hospital — Hospital Building with Red Medical Cross
  HOSPITAL: `<svg viewBox="0 0 32 32" width="24" height="24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect x="5" y="7" width="22" height="20" rx="2.5" fill="#FFFFFF" stroke="#16A34A" stroke-width="1.6"/>
    <rect x="10" y="4" width="12" height="4" rx="1" fill="#16A34A"/>
    <path d="M16 11V19M12 15H20" stroke="#DC2626" stroke-width="2.5" stroke-linecap="round"/>
    <rect x="8" y="22" width="4" height="5" rx="0.5" fill="#CBD5E1"/>
    <rect x="20" y="22" width="4" height="5" rx="0.5" fill="#CBD5E1"/>
    <rect x="14" y="21.5" width="4" height="5.5" rx="0.5" fill="#16A34A"/>
  </svg>`,

  // 6. Disaster Management — Emergency Command Shield & Beacon
  DISASTER_MANAGEMENT: `<svg viewBox="0 0 32 32" width="24" height="24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M16 3L26 7.5V15.5C26 21.8 21.7 26.8 16 29C10.3 26.8 6 21.8 6 15.5V7.5L16 3Z" fill="#7C3AED" stroke="#4C1D95" stroke-width="1.4"/>
    <path d="M16 9L21 18H11L16 9Z" fill="#FDE047"/>
    <circle cx="16" cy="21.5" r="1.4" fill="#FFFFFF"/>
  </svg>`,

  // 7. Public Works — Orange Highway Maintenance Truck
  PUBLIC_WORKS: `<svg viewBox="0 0 32 32" width="24" height="24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect x="4" y="11" width="15" height="10" rx="1.5" fill="#F97316" stroke="#9A3412" stroke-width="1.2"/>
    <path d="M19 13H25L28 17V21H19V13Z" fill="#FB923C" stroke="#9A3412" stroke-width="1.2"/>
    <rect x="20.5" y="14.5" width="4" height="3" rx="0.5" fill="#E0F2FE"/>
    <circle cx="22" cy="11.5" r="1.6" fill="#FACC15"/>
    <circle cx="10" cy="22.5" r="2.6" fill="#1E293B" stroke="#E2E8F0" stroke-width="1"/>
    <circle cx="23.5" cy="22.5" r="2.6" fill="#1E293B" stroke="#E2E8F0" stroke-width="1"/>
    <path d="M5 17.5H18" stroke="#FEF08A" stroke-width="1.5" stroke-dasharray="2 1.5"/>
  </svg>`,

  // 8. Electricity — Utility Power Vehicle / High-Voltage Bolt
  ELECTRICITY: `<svg viewBox="0 0 32 32" width="24" height="24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect x="5" y="10" width="22" height="13" rx="2.5" fill="#FEF08A" stroke="#CA8A04" stroke-width="1.4"/>
    <path d="M17.5 6L11.5 16.5H16L14.5 25L20.5 14.5H16L17.5 6Z" fill="#CA8A04" stroke="#854D0E" stroke-width="1" stroke-linejoin="round"/>
    <circle cx="10" cy="24.5" r="2.2" fill="#1E293B"/>
    <circle cx="22" cy="24.5" r="2.2" fill="#1E293B"/>
  </svg>`,

  // 9. Water & Sewerage — Water Utility Tanker
  WATER_SEWERAGE: `<svg viewBox="0 0 32 32" width="24" height="24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect x="4" y="11" width="16" height="10" rx="4" fill="#0284C7" stroke="#075985" stroke-width="1.2"/>
    <path d="M20 13.5H25.5L28 17.5V21H20V13.5Z" fill="#38BDF8" stroke="#075985" stroke-width="1.2"/>
    <path d="M12 13C12 13 9.5 16 9.5 17.6C9.5 19 10.6 20 12 20C13.4 20 14.5 19 14.5 17.6C14.5 16 12 13 12 13Z" fill="#E0F2FE"/>
    <circle cx="10" cy="22.5" r="2.5" fill="#1E293B" stroke="#E2E8F0" stroke-width="1"/>
    <circle cx="23.5" cy="22.5" r="2.5" fill="#1E293B" stroke="#E2E8F0" stroke-width="1"/>
  </svg>`,

  // 10. Weather & Environment — Environmental Sensor / Weather Station
  WEATHER_ENV: `<svg viewBox="0 0 32 32" width="24" height="24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M9 19H22.5C24.7 19 26.5 17.2 26.5 15C26.5 13 25 11.3 23 11C22.2 7.8 19.3 5.5 15.8 5.5C11.8 5.5 8.5 8.8 8.5 12.8C6.5 13.3 5 15 5 17C5 18.1 6.8 19 9 19Z" fill="#38BDF8" stroke="#0369A1" stroke-width="1.3"/>
    <path d="M11 22.5L9.5 26M16 22.5L14.5 26M21 22.5L19.5 26" stroke="#0284C7" stroke-width="1.8" stroke-linecap="round"/>
  </svg>`,

  // 11. Emergency Communications — Comms Tower with Signal Waves
  EMERGENCY_COMMS: `<svg viewBox="0 0 32 32" width="24" height="24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M16 12L11 27H21L16 12Z" fill="#E0E7FF" stroke="#4F46E5" stroke-width="1.5" stroke-linejoin="round"/>
    <circle cx="16" cy="10" r="2.2" fill="#4F46E5"/>
    <path d="M11 7.5C8.8 9.5 8.8 12.5 11 14.5M21 7.5C23.2 9.5 23.2 12.5 21 14.5" stroke="#4F46E5" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M8 5C4.8 8 4.8 14 8 17M24 5C27.2 8 27.2 14 24 17" stroke="#818CF8" stroke-width="1.4" stroke-linecap="round"/>
  </svg>`,

  // 12. City Administration — Command Center Building
  CITY_ADMIN: `<svg viewBox="0 0 32 32" width="24" height="24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M4 12L16 5L28 12H4Z" fill="#1E293B"/>
    <rect x="6" y="12" width="20" height="14" fill="#FFFFFF" stroke="#1E293B" stroke-width="1.4"/>
    <path d="M10 15V23M16 15V23M22 15V23" stroke="#2563EB" stroke-width="2" stroke-linecap="round"/>
    <rect x="4" y="26" width="24" height="2.5" rx="1" fill="#334155"/>
  </svg>`,
};

export const INCIDENT_ALERT_SVG = (color: string): string => `<svg viewBox="0 0 32 32" width="24" height="24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <path d="M16 4L29 26H3L16 4Z" fill="${color}" stroke="#FFFFFF" stroke-width="1.8" stroke-linejoin="round"/>
  <path d="M16 12V18.5" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round"/>
  <circle cx="16" cy="22.5" r="1.4" fill="#FFFFFF"/>
</svg>`;

export const FALLBACK_MARKER_SVG = `<svg viewBox="0 0 32 32" width="24" height="24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <circle cx="16" cy="16" r="10" fill="#2563EB" stroke="#FFFFFF" stroke-width="2"/>
  <circle cx="16" cy="16" r="3.5" fill="#FFFFFF"/>
</svg>`;

export function getDepartmentSvg(deptId: DepartmentId): string {
  return DEPARTMENT_SVG_ICONS[deptId] ?? FALLBACK_MARKER_SVG;
}

export function getInfrastructureSvg(type: InfrastructureNode["type"]): string {
  switch (type) {
    case "POWER_SUBSTATION":
      return DEPARTMENT_SVG_ICONS.ELECTRICITY;
    case "WATER_PUMP":
      return DEPARTMENT_SVG_ICONS.WATER_SEWERAGE;
    case "COMMS_TOWER":
      return DEPARTMENT_SVG_ICONS.EMERGENCY_COMMS;
    case "ROAD_JUNCTION":
      return DEPARTMENT_SVG_ICONS.TRAFFIC;
    default:
      return FALLBACK_MARKER_SVG;
  }
}

export function buildBadgeMarkerHtml(
  svg: string,
  options?: { ringColor?: string; size?: number; pulse?: boolean }
): string {
  const size = options?.size ?? 34;
  const ring = options?.ringColor ?? "#E5EAF1";
  const pulseStyle = options?.pulse
    ? `box-shadow:0 0 0 4px ${ring}33, 0 3px 10px rgba(23,32,51,0.28);`
    : `box-shadow:0 2px 8px rgba(23,32,51,0.22);`;

  return `<div style="width:${size}px;height:${size}px;border-radius:50%;background:#FFFFFF;border:2px solid ${ring};display:flex;align-items:center;justify-content:center;${pulseStyle}">${svg}</div>`;
}
