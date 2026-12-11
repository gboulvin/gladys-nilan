// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. This module provides the defaults and normalizes the object
// received from the SDK, so the rest of the code never deals with `undefined`.
// -----------------------------------------------------------------------------

// Defaults: they MUST stay consistent with the `default` values declared in the
// `config_schema` of the manifest (the host has none: the user must set it).
export const DEFAULT_CONFIG = {
  host: '',
  port: 502,
  unit_id: 1,
  // Seconds between two reads. Gladys polls at most once a minute: slower
  // intervals are applied by skipping polls (see createPoller).
  poll_frequency: 300,
};

const numberOr = (value, fallback) => {
  const n = Number(value ?? fallback);
  return Number.isFinite(n) ? n : fallback;
};

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    host: String(raw.host ?? DEFAULT_CONFIG.host).trim(),
    // Config may arrive as strings from a form.
    port: numberOr(raw.port, DEFAULT_CONFIG.port),
    unit_id: numberOr(raw.unit_id, DEFAULT_CONFIG.unit_id),
    poll_frequency: numberOr(raw.poll_frequency, DEFAULT_CONFIG.poll_frequency),
  };
}
