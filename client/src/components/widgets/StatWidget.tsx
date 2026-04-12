import type { WidgetProps } from '@/lib/widgets/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface StatWidgetProps {
  label?: string;
  value?: string | number;
  change?: number;
  trend?: 'up' | 'down' | 'neutral';
}

export function StatWidget({ instance }: WidgetProps) {
  const props = instance.props as StatWidgetProps;
  const { label = 'Stat', value = '0', change, trend = 'neutral' } = props;

  const trendColor = 
    trend === 'up' ? 'text-green-600 dark:text-green-400' :
    trend === 'down' ? 'text-red-600 dark:text-red-400' :
    'text-muted-foreground';

  return (
    <div className="space-y-2">
      <div className="text-sm text-muted-foreground">{label}</div>
      <div className="text-3xl font-bold">{value}</div>
      {change !== undefined && (
        <div className={`text-sm ${trendColor}`}>
          {trend === 'up' ? '↑' : trend === 'down' ? '↓' : ''} {Math.abs(change)}%
        </div>
      )}
    </div>
  );
}
