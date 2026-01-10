import type { WidgetProps } from '@/lib/widgets/types';

interface ChartWidgetProps {
  chartType?: 'line' | 'bar' | 'pie';
  data?: Array<Record<string, unknown>>;
  title?: string;
}

export function ChartWidget({ instance }: WidgetProps) {
  const props = instance.props as ChartWidgetProps;
  const { chartType = 'line', data = [], title = 'Chart' } = props;

  // Placeholder - will be enhanced with actual chart library integration
  return (
    <div className="space-y-2">
      <div className="text-sm font-semibold">{title}</div>
      <div className="h-48 flex items-center justify-center bg-muted/50 rounded-md">
        <p className="text-sm text-muted-foreground">
          {chartType} chart with {data.length} data points
        </p>
      </div>
    </div>
  );
}
