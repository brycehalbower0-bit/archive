import type { WidgetProps } from '@/lib/widgets/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import './StatWidget.css';

interface StatWidgetProps {
  label?: string;
  value?: string | number;
  change?: number;
  trend?: 'up' | 'down' | 'neutral';
}

export function StatWidget({ instance }: WidgetProps) {
  const props = instance.props as StatWidgetProps;
  const { label = 'Stat', value = '0', change, trend = 'neutral' } = props;

  return (
    <div className="stat-widget">
      <div className="stat-widget__label">{label}</div>
      <div className="stat-widget__value">{value}</div>
      {change !== undefined && (
        <div className={`stat-widget__change stat-widget__change--${trend}`}>
          {trend === 'up' ? '↑' : trend === 'down' ? '↓' : ''} {Math.abs(change)}%
        </div>
      )}
    </div>
  );
}
