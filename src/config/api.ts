/**
 * Configuration API – URL de base du backend (VITE_API_URL).
 */

export const API_BASE = (import.meta.env.VITE_API_URL ?? '')
  .replace(/\/$/, '')
