/**
 * Bcrypt wrapper that works in both ESM (development) and CommonJS (production build).
 * 
 * Production: Bundled as CommonJS, require() is available
 * Development: ESM context, use dynamic import
 */

let bcryptCache: typeof import("bcryptjs") | null = null;

// Define require function that works in CommonJS
// @ts-ignore - require exists in CommonJS runtime
declare const require: ((module: string) => any) | undefined;

export async function getBcrypt(): Promise<typeof import("bcryptjs")> {
  if (bcryptCache) return bcryptCache;
  
  // In production (CommonJS after esbuild bundle), require is available
  // Check at runtime (not build time) to avoid esbuild optimization issues
  // @ts-ignore
  const hasRequire = (() => {
    try {
      return typeof require !== 'undefined' && typeof require === 'function';
    } catch {
      return false;
    }
  })();
  
  if (hasRequire) {
    try {
      // @ts-ignore - require is available in CommonJS
      bcryptCache = require("bcryptjs");
      if (bcryptCache && typeof bcryptCache.hash === 'function' && typeof bcryptCache.compare === 'function') {
        return bcryptCache;
      }
    } catch (e) {
      throw new Error(`Failed to load bcryptjs via require(): ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  
  // ESM context (development) - use dynamic import
  // In production build, this path should not be reached if require worked above
  const imported = await import("bcryptjs");
  bcryptCache = imported.default || imported;
  
  if (!bcryptCache || typeof bcryptCache.hash !== 'function' || typeof bcryptCache.compare !== 'function') {
    throw new Error('bcryptjs module is invalid - missing required functions (hash or compare)');
  }
  
  return bcryptCache;
}
