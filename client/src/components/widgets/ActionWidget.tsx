import type { WidgetProps } from '@/lib/widgets/types';
import { Button } from '@/components/ui/button';
import { useLocation } from 'wouter';
import './ActionWidget.css';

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
    <div className="action-widget">
      <div className="action-widget__header">
        <div className="action-widget__label">{label}</div>
        {description && (
          <div className="action-widget__description">{description}</div>
        )}
      </div>
      {action && (
        <Button onClick={handleClick} variant="outline" className="action-widget__btn">
          {action.label || 'Execute'}
        </Button>
      )}
    </div>
  );
}
