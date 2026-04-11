import type {
  ToolSettings,
  CreateToolSettingsRequest,
  UpdateToolSettingsRequest,
  DashboardLayout,
  CreateDashboardLayoutRequest,
  UpdateDashboardLayoutRequest,
} from "@shared/schema";
import type { StorageContext } from "./types";

// ==================== Tool Settings ====================

export async function getToolSettings(
  ctx: StorageContext,
  userId: number,
  toolId: string
): Promise<ToolSettings | undefined> {
  return ctx.data.toolSettings.find(ts => ts.userId === userId && ts.toolId === toolId);
}

export async function getAllToolSettings(
  ctx: StorageContext,
  userId: number
): Promise<ToolSettings[]> {
  return ctx.data.toolSettings.filter(ts => ts.userId === userId);
}

export async function createToolSettings(
  ctx: StorageContext,
  userId: number,
  settings: CreateToolSettingsRequest
): Promise<ToolSettings> {
  const existing = await getToolSettings(ctx, userId, settings.toolId);
  if (existing) {
    throw new Error(`Tool settings for ${settings.toolId} already exist for user ${userId}`);
  }

  const now = new Date();
  const toolSettings: ToolSettings = {
    id: ctx.data.nextToolSettingsId++,
    userId,
    toolId: settings.toolId,
    settings: settings.settings,
    updatedAt: now,
  };

  ctx.data.toolSettings.push(toolSettings);
  await ctx.forceSave();
  return toolSettings;
}

export async function updateToolSettings(
  ctx: StorageContext,
  userId: number,
  toolId: string,
  updates: UpdateToolSettingsRequest
): Promise<ToolSettings> {
  const index = ctx.data.toolSettings.findIndex(ts => ts.userId === userId && ts.toolId === toolId);
  if (index < 0) {
    return createToolSettings(ctx, userId, { toolId, settings: updates.settings || {} });
  }

  const existing = ctx.data.toolSettings[index];
  const updated: ToolSettings = {
    ...existing,
    settings: updates.settings || existing.settings,
    updatedAt: new Date(),
  };

  ctx.data.toolSettings[index] = updated;
  await ctx.forceSave();
  return updated;
}

// ==================== Dashboard Layouts ====================

export async function getDashboardLayout(
  ctx: StorageContext,
  id: number
): Promise<DashboardLayout | undefined> {
  return ctx.data.dashboardLayouts.find(layout => layout.id === id);
}

export async function getUserDashboardLayouts(
  ctx: StorageContext,
  userId: number
): Promise<DashboardLayout[]> {
  return ctx.data.dashboardLayouts
    .filter(layout => layout.userId === userId)
    .sort((a, b) => {
      if (a.isDefault && !b.isDefault) return -1;
      if (!a.isDefault && b.isDefault) return 1;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
}

export async function getDefaultDashboardLayout(
  ctx: StorageContext,
  userId: number
): Promise<DashboardLayout | undefined> {
  return ctx.data.dashboardLayouts.find(
    layout => layout.userId === userId && layout.isDefault
  );
}

export async function createDashboardLayout(
  ctx: StorageContext,
  userId: number,
  layout: CreateDashboardLayoutRequest
): Promise<DashboardLayout> {
  if (layout.isDefault) {
    ctx.data.dashboardLayouts.forEach(l => {
      if (l.userId === userId && l.isDefault) {
        l.isDefault = false;
      }
    });
  }

  const now = new Date();
  const dashboardLayout: DashboardLayout = {
    id: ctx.data.nextDashboardLayoutId++,
    userId,
    name: layout.name,
    widgets: layout.widgets,
    columns: layout.columns || 12,
    isDefault: layout.isDefault || false,
    createdAt: now,
    updatedAt: now,
  };

  ctx.data.dashboardLayouts.push(dashboardLayout);
  await ctx.forceSave();
  return dashboardLayout;
}

export async function updateDashboardLayout(
  ctx: StorageContext,
  id: number,
  layout: UpdateDashboardLayoutRequest
): Promise<DashboardLayout> {
  const index = ctx.data.dashboardLayouts.findIndex(l => l.id === id);
  if (index < 0) {
    throw new Error(`Dashboard layout ${id} not found`);
  }

  const existing = ctx.data.dashboardLayouts[index];

  if (layout.isDefault && !existing.isDefault) {
    ctx.data.dashboardLayouts.forEach(l => {
      if (l.userId === existing.userId && l.id !== id && l.isDefault) {
        l.isDefault = false;
      }
    });
  }

  const updated: DashboardLayout = {
    ...existing,
    name: layout.name ?? existing.name,
    widgets: layout.widgets ?? existing.widgets,
    columns: layout.columns ?? existing.columns,
    isDefault: layout.isDefault ?? existing.isDefault,
    updatedAt: new Date(),
  };

  ctx.data.dashboardLayouts[index] = updated;
  await ctx.forceSave();
  return updated;
}

export async function deleteDashboardLayout(
  ctx: StorageContext,
  id: number
): Promise<void> {
  const index = ctx.data.dashboardLayouts.findIndex(l => l.id === id);
  if (index < 0) {
    throw new Error(`Dashboard layout ${id} not found`);
  }
  ctx.data.dashboardLayouts.splice(index, 1);
  await ctx.forceSave();
}

export async function setDefaultDashboardLayout(
  ctx: StorageContext,
  userId: number,
  layoutId: number
): Promise<void> {
  ctx.data.dashboardLayouts.forEach(layout => {
    if (layout.userId === userId) {
      layout.isDefault = layout.id === layoutId;
    }
  });
  await ctx.forceSave();
}
