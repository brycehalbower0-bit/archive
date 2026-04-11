import type {
  FeaturePermission,
  FeaturePermissionType,
  UpdateUserPermissionsRequest,
} from "@shared/schema";
import { featurePermissionTypes } from "@shared/schema";
import type { StorageContext } from "./types";

// ---------------------------------------------------------------------------
// Module-level cache: userId → FeaturePermission[]
// Invalidated on every mutation path. No TTL — correctness over cleverness.
// ---------------------------------------------------------------------------
const permissionsCache = new Map<number, FeaturePermission[]>();

function cachePermissions(userId: number, perms: FeaturePermission[]): void {
  permissionsCache.set(userId, perms);
}

function invalidatePermissions(userId: number): void {
  permissionsCache.delete(userId);
}

export async function getUserPermissions(
  ctx: StorageContext,
  userId: number
): Promise<FeaturePermission[]> {
  await ctx.ensureInitialized();
  const cached = permissionsCache.get(userId);
  if (cached !== undefined) return cached;
  const perms = ctx.data.featurePermissions.filter(p => p.userId === userId);
  cachePermissions(userId, perms);
  return perms;
}

export async function hasPermission(
  ctx: StorageContext,
  userId: number,
  feature: FeaturePermissionType
): Promise<boolean> {
  await ctx.ensureInitialized();
  // Use cached permissions list when available.
  const cached = permissionsCache.get(userId);
  const perms = cached ?? ctx.data.featurePermissions;
  const perm = perms.find(
    cached
      ? (p) => p.feature === feature
      : (p) => p.userId === userId && p.feature === feature
  );

  // Tools are default-allowed if no explicit permission exists.
  if (feature.startsWith("tool:")) {
    if (!perm) return true;
    return perm.granted;
  }

  // UI styles / features require explicit grant.
  return !!perm && perm.granted;
}

export async function grantPermission(
  ctx: StorageContext,
  userId: number,
  feature: FeaturePermissionType,
  grantedBy: number
): Promise<FeaturePermission> {
  await ctx.ensureInitialized();
  const now = new Date().toISOString();
  const existingIndex = ctx.data.featurePermissions.findIndex(
    p => p.userId === userId && p.feature === feature
  );

  if (existingIndex !== -1) {
    const existing = ctx.data.featurePermissions[existingIndex];
    const updated: FeaturePermission = {
      ...existing,
      granted: true,
      grantedBy,
      grantedAt: now,
      updatedAt: now,
    };
    ctx.data.featurePermissions[existingIndex] = updated;
    invalidatePermissions(userId);
    await ctx.forceSave();
    return updated;
  }

  const perm: FeaturePermission = {
    id: ctx.data.nextFeaturePermissionId++,
    userId,
    feature,
    granted: true,
    grantedBy,
    grantedAt: now,
    createdAt: now,
    updatedAt: now,
  };
  ctx.data.featurePermissions.push(perm);
  invalidatePermissions(userId);
  await ctx.forceSave();
  return perm;
}

export async function revokePermission(
  ctx: StorageContext,
  userId: number,
  feature: FeaturePermissionType
): Promise<void> {
  await ctx.ensureInitialized();
  const idx = ctx.data.featurePermissions.findIndex(
    p => p.userId === userId && p.feature === feature
  );
  if (idx === -1) return;

  // For tools, keep a record with granted=false so we know it was explicitly revoked.
  const perm = ctx.data.featurePermissions[idx];
  const now = new Date().toISOString();
  ctx.data.featurePermissions[idx] = {
    ...perm,
    granted: false,
    updatedAt: now,
  };
  invalidatePermissions(userId);
  await ctx.forceSave();
}

export async function updateUserPermissions(
  ctx: StorageContext,
  userId: number,
  updates: UpdateUserPermissionsRequest,
  grantedBy: number
): Promise<FeaturePermission[]> {
  await ctx.ensureInitialized();
  const now = new Date().toISOString();
  const current = ctx.data.featurePermissions.filter(p => p.userId === userId);
  const byFeature = new Map<FeaturePermissionType, FeaturePermission>();
  for (const perm of current) {
    byFeature.set(perm.feature, perm);
  }

  const result: FeaturePermission[] = [];

  (Object.entries(updates.permissions) as [FeaturePermissionType, boolean][]).forEach(
    ([feature, shouldGrant]) => {
      const existing = byFeature.get(feature);
      if (existing) {
        if (existing.granted === shouldGrant) {
          result.push(existing);
          return;
        }
        const updated: FeaturePermission = {
          ...existing,
          granted: shouldGrant,
          grantedBy: shouldGrant ? grantedBy : existing.grantedBy,
          grantedAt: shouldGrant ? now : existing.grantedAt,
          updatedAt: now,
        };
        const idx = ctx.data.featurePermissions.findIndex(p => p.id === existing.id);
        if (idx !== -1) {
          ctx.data.featurePermissions[idx] = updated;
        }
        result.push(updated);
      } else {
        const perm: FeaturePermission = {
          id: ctx.data.nextFeaturePermissionId++,
          userId,
          feature,
          granted: shouldGrant,
          grantedBy,
          grantedAt: now,
          createdAt: now,
          updatedAt: now,
        };
        ctx.data.featurePermissions.push(perm);
        result.push(perm);
      }
    }
  );

  invalidatePermissions(userId);
  await ctx.forceSave();
  return result;
}

/**
 * Seed default tool permissions (all tools) for a specific user.
 * Safe to call multiple times; will not create duplicates.
 */
export async function seedDefaultToolPermissions(
  ctx: StorageContext,
  userId: number
): Promise<void> {
  const existing = ctx.data.featurePermissions.filter(
    p => p.userId === userId && p.feature.startsWith("tool:")
  );
  if (existing.length > 0) {
    return;
  }

  const now = new Date().toISOString();
  const toolFeatures = featurePermissionTypes.filter(f => f.startsWith("tool:"));
  for (const feature of toolFeatures) {
    const perm: FeaturePermission = {
      id: ctx.data.nextFeaturePermissionId++,
      userId,
      feature,
      granted: true,
      grantedBy: userId,
      grantedAt: now,
      createdAt: now,
      updatedAt: now,
    };
    ctx.data.featurePermissions.push(perm);
  }
}

/** Seed default tool permissions for all existing users (idempotent). */
export async function seedDefaultToolPermissionsForAllUsers(
  ctx: StorageContext
): Promise<void> {
  const users = ctx.data.users;
  if (!users || users.length === 0) return;
  for (const user of users) {
    await seedDefaultToolPermissions(ctx, user.id);
  }
}
