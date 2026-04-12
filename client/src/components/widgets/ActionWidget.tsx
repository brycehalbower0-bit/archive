import type { WidgetProps } from '@/lib/widgets/types';
import { Button } from '@/components/ui/button';
import { useLocation } from 'wouter';

interface ActionWidgetProps {
  label?: string;
  description?: string;
  action?: {
    type: 'navigate' | 'callback';
    path?: string;
    label?: string;
  };
}

export function ActionWidget({ instance }: WidgetProps) {
  const props = instance.props as ActionWidgetProps;
  const [, navigate] = useLocation();
  const { label = 'Action', description, action } = props;

  const handleClick = () => {
    if (action?.type === 'navigate' && action.path) {
      navigate(action.path);
    }
  };

  return (
    <div className="space-y-3">
      <div>
        <div className="text-sm font-semibold">{label}</div>
        {description && (
          <div className="text-xs text-muted-foreground mt-1">{description}</div>
        )}
      </div>
      {action && (
        <Button onClick={handleClick} variant="outline" className="w-full">
          {action.label || 'Execute'}
        </Button>
      )}
    </div>
  );
}
