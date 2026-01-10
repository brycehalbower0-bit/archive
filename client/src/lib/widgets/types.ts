import type { ReactNode } from 'react';
import type { z } from 'zod';

export type WidgetType = 'stat' | 'chart' | 'list' | 'action';

export type ToolId = 'budget' | 'inventory' | 'calendar' | 'todo' | 'games' | 'stats';

export interface WidgetPosition {
  row: number;
  col: number;
  width: number; // 1-12 (grid columns)
  height: number; // Minimum rows
}

export interface WidgetInstance {
  id: string;
  widgetId: string; // Reference to widget definition ID
  toolId: ToolId;
  props: Record<string, unknown>;
  position: WidgetPosition;
}

export interface WidgetProps {
  instance: WidgetInstance;
  settings?: Record<string, unknown>;
  onUpdate?: (props: Record<string, unknown>) => void;
}

export interface WidgetDefinition {
  id: string;
  toolId: ToolId;
  name: string;
  description: string;
  type: WidgetType;
  component: React.ComponentType<WidgetProps>;
  defaultProps: Record<string, unknown>;
  defaultPosition: WidgetPosition;
  configSchema?: z.ZodSchema; // For validation
  icon?: ReactNode;
}

export interface WidgetRegistry {
  register(widget: WidgetDefinition): void;
  get(id: string): WidgetDefinition | undefined;
  getByTool(toolId: ToolId): WidgetDefinition[];
  getAll(): WidgetDefinition[];
}
