/**
 * Bcrypt wrapper that works in both ESM (development) and CommonJS (production build).
 *
 * bcryptjs ships its own type declarations, so no @ts-ignore is needed.
 * In production the bundle is CJS; dynamic import() still resolves correctly
 * because esbuild rewrites it to require() at build time.
 */

import * as bcryptDefault from "bcryptjs";

// bcryptjs exports may come as a default-export object (ESM interop) or a
// namespace (CJS require). Normalise to a single reference.
const _bcrypt: typeof bcryptDefault =
  (bcryptDefault as any).default ?? bcryptDefault;

export async function getBcrypt(): Promise<typeof bcryptDefault> {
  return _bcrypt;
}
