import type { Express } from "express";
import { api } from "@shared/routes";
import { storage } from "../storage";
import { requireAuth, requireRole, validateIdParam, asyncHandler } from "./helpers";

export function registerPermissionsRoutes(app: Express): void {
  // ==================== Admin Permission Routes ====================
  app.get(
    api.permissions.adminGetForUser.path,
    requireRole(["admin"]),
    asyncHandler("ADMIN_GET_PERMISSIONS", async (req, res) => {
      const id = validateIdParam(req, res, "id");
      if (id === null) return;

      const user = await storage.getUserById(id);
      if (!user) {
        res.status(404).json({ message: "User not found" });
        return;
      }

      const perms = await storage.getUserPermissions(id);
      res.json(
        perms.map((p) => ({
          ...p,
          createdAt: p.createdAt,
          updatedAt: p.updatedAt,
        }))
      );
    })
  );

  app.put(
    api.permissions.adminUpdateForUser.path,
    requireRole(["admin"]),
    asyncHandler("ADMIN_UPDATE_PERMISSIONS", async (req, res) => {
      const adminId = req.session.userId!;
      const id = validateIdParam(req, res, "id");
      if (id === null) return;

      const user = await storage.getUserById(id);
      if (!user) {
        res.status(404).json({ message: "User not found" });
        return;
      }

      const input = api.permissions.adminUpdateForUser.input.parse(req.body);
      const updated = await storage.updateUserPermissions(id, input, adminId);
      res.json(updated);
    })
  );

  // ==================== Current User Permissions ====================
  app.get(
    api.permissions.me.path,
    requireAuth,
    asyncHandler("GET_MY_PERMISSIONS", async (req, res) => {
      const userId = req.session.userId!;
      const perms = await storage.getUserPermissions(userId);
      res.json(perms);
    })
  );
}

