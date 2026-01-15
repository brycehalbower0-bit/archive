import type { Express } from "express";
import { api } from "@shared/routes";
import { storage } from "../storage";
import { requireAuth, createAuditLog, asyncHandler, validateIdParam } from "./helpers";

export function registerSettingsRoutes(app: Express): void {
  // ==================== User Preferences Routes ====================
  app.get(api.preferences.get.path, requireAuth, asyncHandler('GET_PREFERENCES', async (req, res) => {
    const userId = req.session.userId!;
    const prefs = await storage.getUserPreferences(userId);
    const result = prefs || {
      themeMode: 'system' as const,
      uiScale: 'medium' as const,
      language: 'en' as const,
      customColors: null,
    };
    res.json(result);
  }));

  app.put(api.preferences.save.path, requireAuth, asyncHandler('SAVE_PREFERENCES', async (req, res) => {
    const userId = req.session.userId!;
    const input = api.preferences.save.input.parse(req.body);
    const prefs = await storage.saveUserPreferences({
      userId,
      themeMode: input.themeMode,
      uiScale: input.uiScale,
      language: input.language,
      customColors: input.customColors,
    });
    await createAuditLog(userId, 'update', 'preferences', userId, { 
      themeMode: input.themeMode, 
      uiScale: input.uiScale,
      language: input.language
    }, req);
    res.json(prefs);
  }));

  // ==================== Tool Settings Routes ====================
  app.get(api.toolSettings.getAll.path, requireAuth, asyncHandler('GET_ALL_TOOL_SETTINGS', async (req, res) => {
    const userId = req.session.userId!;
    const settings = await storage.getAllToolSettings(userId);
    const result = settings.map(s => ({
      ...s,
      updatedAt: s.updatedAt.toISOString(),
    }));
    res.json(result);
  }));

  app.get(api.toolSettings.get.path, requireAuth, asyncHandler('GET_TOOL_SETTINGS', async (req, res) => {
    const userId = req.session.userId!;
    const toolId = req.params.toolId;
    const settings = await storage.getToolSettings(userId, toolId);
    if (!settings) {
      return res.status(404).json({ message: 'Tool settings not found' });
    }
    const result = {
      ...settings,
      updatedAt: settings.updatedAt.toISOString(),
    };
    res.json(result);
  }));

  app.post(api.toolSettings.create.path, requireAuth, asyncHandler('CREATE_TOOL_SETTINGS', async (req, res) => {
    const userId = req.session.userId!;
    const input = api.toolSettings.create.input.parse(req.body);
    try {
      const settings = await storage.createToolSettings(userId, input);
      const result = {
        ...settings,
        updatedAt: settings.updatedAt.toISOString(),
      };
      await createAuditLog(userId, 'create', 'toolSettings', settings.id, { toolId: input.toolId }, req);
      res.status(201).json(result);
    } catch (err) {
      if (err instanceof Error && err.message.includes('already exist')) {
        res.status(400).json({ message: err.message });
        return;
      }
      throw err;
    }
  }));

  app.put(api.toolSettings.update.path, requireAuth, asyncHandler('UPDATE_TOOL_SETTINGS', async (req, res) => {
    const userId = req.session.userId!;
    const toolId = req.params.toolId;
    const input = api.toolSettings.update.input.parse(req.body);
    const settings = await storage.updateToolSettings(userId, toolId, input);
    const result = {
      ...settings,
      updatedAt: settings.updatedAt.toISOString(),
    };
    await createAuditLog(userId, 'update', 'toolSettings', settings.id, { toolId }, req);
    res.json(result);
  }));

  // ==================== Dashboard Layout Routes ====================
  app.get(api.dashboard.layouts.list.path, requireAuth, asyncHandler('GET_DASHBOARD_LAYOUTS', async (req, res) => {
    const userId = req.session.userId!;
    const layouts = await storage.getUserDashboardLayouts(userId);
    const result = layouts.map(l => ({
      ...l,
      createdAt: l.createdAt.toISOString(),
      updatedAt: l.updatedAt.toISOString(),
    }));
    res.json(result);
  }));

  app.get(api.dashboard.layouts.default.path, requireAuth, asyncHandler('GET_DEFAULT_DASHBOARD_LAYOUT', async (req, res) => {
    const userId = req.session.userId!;
    const layout = await storage.getDefaultDashboardLayout(userId);
    if (!layout) {
      return res.json(null);
    }
    const result = {
      ...layout,
      createdAt: layout.createdAt.toISOString(),
      updatedAt: layout.updatedAt.toISOString(),
    };
    res.json(result);
  }));

  app.get(api.dashboard.layouts.get.path, requireAuth, asyncHandler('GET_DASHBOARD_LAYOUT', async (req, res) => {
    const userId = req.session.userId!;
    const id = validateIdParam(req, res, 'id');
    if (id === null) return;
    const layout = await storage.getDashboardLayout(id);
    if (!layout) {
      return res.status(404).json({ message: 'Dashboard layout not found' });
    }
    if (layout.userId !== userId) {
      return res.status(403).json({ message: 'Unauthorized' });
    }
    const result = {
      ...layout,
      createdAt: layout.createdAt.toISOString(),
      updatedAt: layout.updatedAt.toISOString(),
    };
    res.json(result);
  }));

  app.post(api.dashboard.layouts.create.path, requireAuth, asyncHandler('CREATE_DASHBOARD_LAYOUT', async (req, res) => {
    const userId = req.session.userId!;
    const input = api.dashboard.layouts.create.input.parse(req.body);
    const layout = await storage.createDashboardLayout(userId, input);
    const result = {
      ...layout,
      createdAt: layout.createdAt.toISOString(),
      updatedAt: layout.updatedAt.toISOString(),
    };
    await createAuditLog(userId, 'create', 'dashboardLayout', layout.id, { name: input.name }, req);
    res.status(201).json(result);
  }));

  app.put(api.dashboard.layouts.update.path, requireAuth, asyncHandler('UPDATE_DASHBOARD_LAYOUT', async (req, res) => {
    const userId = req.session.userId!;
    const id = validateIdParam(req, res, 'id');
    if (id === null) return;
    const layout = await storage.getDashboardLayout(id);
    if (!layout) {
      return res.status(404).json({ message: 'Dashboard layout not found' });
    }
    if (layout.userId !== userId) {
      return res.status(403).json({ message: 'Unauthorized' });
    }
    const input = api.dashboard.layouts.update.input.parse(req.body);
    const updated = await storage.updateDashboardLayout(id, input);
    const result = {
      ...updated,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    };
    await createAuditLog(userId, 'update', 'dashboardLayout', id, {}, req);
    res.json(result);
  }));

  app.delete(api.dashboard.layouts.delete.path, requireAuth, asyncHandler('DELETE_DASHBOARD_LAYOUT', async (req, res) => {
    const userId = req.session.userId!;
    const id = validateIdParam(req, res, 'id');
    if (id === null) return;
    const layout = await storage.getDashboardLayout(id);
    if (!layout) {
      return res.status(404).json({ message: 'Dashboard layout not found' });
    }
    if (layout.userId !== userId) {
      return res.status(403).json({ message: 'Unauthorized' });
    }
    await storage.deleteDashboardLayout(id);
    await createAuditLog(userId, 'delete', 'dashboardLayout', id, {}, req);
    res.json({ message: 'Dashboard layout deleted' });
  }));

  app.post(api.dashboard.layouts.setDefault.path, requireAuth, asyncHandler('SET_DEFAULT_DASHBOARD_LAYOUT', async (req, res) => {
    const userId = req.session.userId!;
    const id = validateIdParam(req, res, 'id');
    if (id === null) return;
    const layout = await storage.getDashboardLayout(id);
    if (!layout) {
      return res.status(404).json({ message: 'Dashboard layout not found' });
    }
    if (layout.userId !== userId) {
      return res.status(403).json({ message: 'Unauthorized' });
    }
    await storage.setDefaultDashboardLayout(userId, id);
    await createAuditLog(userId, 'update', 'dashboardLayout', id, { action: 'setDefault' }, req);
    res.json({ message: 'Default dashboard layout updated' });
  }));
}
