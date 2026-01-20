import type { Express } from "express";
import { api } from "@shared/routes";
import { z } from "zod";
import { storage } from "../storage";
import { requireAuth, createAuditLog, validateIdParam, asyncHandler, requireToolPermission } from "./helpers";

export function registerItemsRoutes(app: Express): void {
  // ==================== Item Routes ====================
  app.get(api.items.list.path, requireAuth, requireToolPermission("tool:inventory"), asyncHandler('GET_ITEMS', async (req, res) => {
    const userId = req.session.userId!;
    const search = req.query.search as string | undefined;
    const items = await storage.getItems(userId, search);
    res.json(items);
  }));

  app.get(api.items.get.path, requireAuth, requireToolPermission("tool:inventory"), asyncHandler('GET_ITEM', async (req, res) => {
    const userId = req.session.userId!;
    const id = validateIdParam(req, res, 'id');
    if (id === null) return;
    const item = await storage.getItem(id);
    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }
    if (item.userId !== userId) {
      return res.status(404).json({ message: 'Item not found' });
    }
    res.json(item);
  }));

  app.post(api.items.create.path, requireAuth, requireToolPermission("tool:inventory"), asyncHandler('CREATE_ITEM', async (req, res) => {
    const userId = req.session.userId!;
    const input = api.items.create.input.parse(req.body);
    const item = await storage.createItem(userId, input);
    await createAuditLog(userId, 'create', 'item', item.id, { name: item.name }, req);
    res.status(201).json(item);
  }));

  app.put(api.items.update.path, requireAuth, requireToolPermission("tool:inventory"), asyncHandler('UPDATE_ITEM', async (req, res) => {
    const userId = req.session.userId!;
    const id = validateIdParam(req, res);
    if (id === null) return;
    const input = api.items.update.input.parse(req.body);
    const existing = await storage.getItem(id);
    if (!existing) {
      return res.status(404).json({ message: 'Item not found' });
    }
    if (existing.userId !== userId) {
      return res.status(404).json({ message: 'Item not found' });
    }
    const updated = await storage.updateItem(id, input);
    await createAuditLog(userId, 'update', 'item', id, { name: updated.name }, req);
    res.json(updated);
  }));

  app.delete(api.items.delete.path, requireAuth, requireToolPermission("tool:inventory"), asyncHandler('DELETE_ITEM', async (req, res) => {
    const userId = req.session.userId!;
    const id = validateIdParam(req, res);
    if (id === null) return;
    const existing = await storage.getItem(id);
    if (!existing) {
      return res.status(404).json({ message: 'Item not found' });
    }
    if (existing.userId !== userId) {
      return res.status(404).json({ message: 'Item not found' });
    }
    await storage.deleteItem(id);
    await createAuditLog(userId, 'delete', 'item', id, { name: existing.name }, req);
    res.sendStatus(204);
  }));
}
