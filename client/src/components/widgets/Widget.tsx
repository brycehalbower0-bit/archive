import type { WidgetProps } from '@/lib/widgets/types';
import { widgetRegistry } from '@/lib/widgets/registry';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function Widget({ instance }: WidgetProps) {
  const definition = widgetRegistry.get(instance.widgetId);
  
  if (!definition) {
    return (
      <Card>
        <CardContent className="p-4">
          <p className="text-muted-foreground">Widget not found: {instance.widgetId}</p>
        </CardContent>
      </Card>
    );
  }

  const Component = definition.component;
  
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-lg">{definition.name}</CardTitle>
      </CardHeader>
      <CardContent>
        <Component instance={instance} />
      </CardContent>
    </Card>
  );
}
