import type { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { storage } from "../storage";
import type { UserRole, FeaturePermissionType } from "@shared/schema";

/**
 * Logs backend operations with timestamps and phases.
 */
export function logBackend(action: string, phase: 'start' | 'success' | 'error', details?: Record<string, unknown>): void {
  const timestamp = new Date().toISOString();
  const prefix = phase === 'start' ? '[BACKEND START]' : phase === 'success' ? '[BACKEND COMPLETE]' : '[BACKEND ERROR]';
  console.log(`${prefix} ${timestamp} | ${action}`, details ? JSON.stringify(details) : '');
}

/**
 * Middleware to require authentication.
 */
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!req.session.userId) {
    res.status(401).json({ message: 'Not authenticated' });
    return;
  }
  next();
}

/**
 * Middleware factory to require specific user roles.
 * Note: 'tester' role is treated as 'user' (tester features are available to all users).
 */
export function requireRole(allowedRoles: UserRole[]) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    if (!req.session.userId) {
      res.status(401).json({ message: 'Not authenticated' });
      return;
    }
    
    try {
      const user = await storage.getUserById(req.session.userId);
      if (!user) {
        res.status(401).json({ message: 'User not found' });
        return;
      }
      
      // Normalize role: tester is treated as user (all users have access to games/features)
      const normalizedRole: UserRole = user.role === 'tester' ? 'user' : user.role;
      
      // Check if role is allowed (admin has access to everything, user has access to user endpoints)
      const isAllowed = allowedRoles.includes(normalizedRole) || 
                       (allowedRoles.includes('user') && normalizedRole === 'user') ||
                       normalizedRole === 'admin'; // Admin can access everything
      
      if (!isAllowed) {
        res.status(403).json({ message: 'Insufficient permissions' });
        return;
      }
      
      (req as any).user = user; // Attach user to request
      next();
    } catch (err) {
      res.status(500).json({ message: 'Server error' });
      return;
    }
  };
}

/**
 * Creates an audit log entry for tracking user actions.
 * Does not throw errors to avoid breaking the request flow.
 */
export async function createAuditLog(
  userId: number,
  action: string,
  resource: string,
  resourceId?: number,
  details?: Record<string, unknown>,
  req?: Request
): Promise<void> {
  try {
    // Get IP address, handling proxy headers
    const ipAddress = req?.ip || 
                     req?.headers['x-forwarded-for']?.toString().split(',')[0]?.trim() ||
                     req?.socket.remoteAddress ||
                     'unknown';
    
    await storage.createAuditLog({
      userId,
      action,
      resource,
      resourceId,
      details,
      ipAddress: ipAddress.toString(),
      userAgent: req?.get('user-agent'),
    });
  } catch (err) {
    // Don't fail the request if audit logging fails
    console.error('Failed to create audit log:', err);
  }
}

/**
 * Validates and parses a route parameter as a number ID.
 * Returns null if invalid, the number if valid.
 */
export function parseIdParam(param: string | undefined): number | null {
  if (!param) return null;
  const id = Number(param);
  if (isNaN(id) || !Number.isInteger(id) || id <= 0) {
    return null;
  }
  return id;
}

/**
 * Validates an ID parameter from request and sends error response if invalid.
 * Returns true if valid, false if error response was sent.
 */
export function validateIdParam(req: Request, res: Response, paramName: string = 'id'): number | null {
  const id = parseIdParam(req.params[paramName]);
  if (id === null) {
    res.status(400).json({ 
      message: `Invalid ${paramName}: must be a positive integer`,
      field: paramName 
    });
    return null;
  }
  return id;
}

/**
 * Wraps async route handlers to provide consistent error handling and logging.
 * Automatically handles ZodError and general errors with appropriate status codes.
 */
export function asyncHandler(
  action: string,
  handler: (req: Request, res: Response) => Promise<unknown>
) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    logBackend(action, 'start', { userId: req.session.userId });
    try {
      await handler(req, res);
      logBackend(action, 'success', { userId: req.session.userId });
    } catch (err) {
      if (err instanceof z.ZodError) {
        const firstError = err.errors[0];
        logBackend(action, 'error', { validation: firstError.message });
        res.status(400).json({
          message: firstError.message,
          field: firstError.path.length > 0 ? firstError.path.join('.') : undefined,
        });
        return;
      }
      logBackend(action, 'error', { error: String(err) });
      res.status(500).json({ message: 'Server error' });
    }
  };
}

/**
 * Middleware factory to require a specific tool permission.
 * Tools are default-allowed; this only blocks access when permission is explicitly revoked.
 */
export function requireToolPermission(feature: FeaturePermissionType) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    if (!req.session.userId) {
      res.status(401).json({ message: "Not authenticated" });
      return;
    }
    try {
      const userId = req.session.userId!;
      const allowed = await storage.hasPermission(userId, feature);
      if (!allowed) {
        res.status(403).json({ message: "Tool access revoked" });
        return;
      }
      next();
    } catch (err) {
      res.status(500).json({ message: "Server error" });
    }
  };
}


/**
 * Middleware to allow admin role or special developer account.
 */
export function requireAdminOrDev(req: Request, res: Response, next: NextFunction): void {
  if (!req.session.userId) {
    res.status(401).json({ message: 'Not authenticated' });
    return;
  }

  storage.getUserById(req.session.userId)
    .then((user) => {
      if (!user) {
        res.status(401).json({ message: 'User not found' });
        return;
      }

      if (user.role === 'admin' || user.username === 'dev') {
        (req as any).user = user;
        next();
        return;
      }

      res.status(403).json({ message: 'Insufficient permissions' });
    })
    .catch(() => {
      res.status(500).json({ message: 'Server error' });
    });
}
