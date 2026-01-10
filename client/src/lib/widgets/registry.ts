import type { WidgetDefinition, WidgetRegistry, ToolId } from './types';

class WidgetRegistryImpl implements WidgetRegistry {
  private widgets = new Map<string, WidgetDefinition>();

  register(widget: WidgetDefinition): void {
    if (this.widgets.has(widget.id)) {
      console.warn(`Widget with id "${widget.id}" is already registered. Overwriting.`);
    }
    this.widgets.set(widget.id, widget);
  }

  get(id: string): WidgetDefinition | undefined {
    return this.widgets.get(id);
  }

  getByTool(toolId: ToolId): WidgetDefinition[] {
    return Array.from(this.widgets.values()).filter(w => w.toolId === toolId);
  }

  getAll(): WidgetDefinition[] {
    return Array.from(this.widgets.values());
  }
}

export const widgetRegistry = new WidgetRegistryImpl();
