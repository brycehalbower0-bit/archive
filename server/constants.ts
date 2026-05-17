/**
 * Server-side constants — single source of truth for durations,
 * rate-limit budgets, and other numeric literals that were previously
 * scattered inline.
 *
 * Naming convention: <DOMAIN>_<THING>_<UNIT>
 */

// ---- Session ----------------------------------------------------------------
/** Session cookie / store max-age (30 days). Long-lived so admins on a personal
 *  device — notably the susangrant dashboard — don't have to sign in every visit.
 *  Sensitive actions still re-verify via CSRF + admin-flag checks per request. */
export const SESSION_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

// ---- Rate limits ------------------------------------------------------------
// Auth — login endpoint
export const RATE_LIMIT_AUTH_LOGIN_MAX = 5;
export const RATE_LIMIT_AUTH_LOGIN_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

// Auth — signup endpoint
export const RATE_LIMIT_AUTH_SIGNUP_MAX = 3;
export const RATE_LIMIT_AUTH_SIGNUP_WINDOW_MS = 60 * 60 * 1000; // 1 hour

// OAuth callback
export const RATE_LIMIT_OAUTH_MAX = 10;
export const RATE_LIMIT_OAUTH_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

// Admin write endpoints
export const RATE_LIMIT_ADMIN_MAX = 30;
export const RATE_LIMIT_ADMIN_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

// ---- Storage backups --------------------------------------------------------
/** How often the storage engine writes a periodic backup (6 hours). */
export const BACKUP_INTERVAL_MS = 6 * 60 * 60 * 1000;
