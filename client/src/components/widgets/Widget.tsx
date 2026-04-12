import type { WidgetProps } from '@/lib/widgets/types';
import { widgetRegistry } from '@/lib/widgets/registry';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import "./Widget.css";

export function Widget({ instance }: WidgetProps) {
  const definition = widgetRegistry.get(instance.widgetId);

  if (!definition) {
    return (
      <Card>
        <CardContent className="widget-not-found-content">
          <p className="widget-not-found-msg">Widget not found: {instance.widgetId}</p>
        </CardContent>
      </Card>
    );
  }

  const Component = definition.component;

  return (
    <Card className="widget-card">
      <CardHeader>
        <CardTitle className="widget-card__title">{definition.name}</CardTitle>
      </CardHeader>
      <CardContent>
        <Component instance={instance} />
      </CardContent>
    </Card>
  );
}
