import type { WidgetProps } from '@/lib/widgets/types';
import './ChartWidget.css';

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
    <div className="chart-widget">
      <div className="chart-widget__title">{title}</div>
      <div className="chart-widget__placeholder">
        <p className="chart-widget__placeholder-text">
          {chartType} chart with {data.length} data points
        </p>
      </div>
    </div>
  );
}
