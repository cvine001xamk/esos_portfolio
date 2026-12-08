export interface EventOverride {
  description?: string;
  title?: string;
  time?: string;
}

/**
 * Optional per-date overrides for Sijoituskerho events, keyed by local YYYY-MM-DD.
 * Add entries here when a specific meeting has a special topic, guest, or schedule.
 */
export const EVENT_OVERRIDES: Record<string, EventOverride> = {
  // Example:
  // "2026-12-15": {
  //   description: "Pikkujoulut & vuoden 2026 katsaus",
  // },
  "2026-12-15": {
    description: "Joulupuuro",
  },
  "2027-02-16": {
    description: "Vieraana Oskari Valtola",
  },
};
