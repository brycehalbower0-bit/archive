import type { WidgetProps } from '@/lib/widgets/types';

interface ListItem {
  id: string;
  title: string;
  subtitle?: string;
  metadata?: string;
}

interface ListWidgetProps {
  items?: ListItem[];
  title?: string;
  maxItems?: number;
}

export function ListWidget({ instance }: WidgetProps) {
  const props = instance.props as ListWidgetProps;
  const { items = [], title = 'List', maxItems = 5 } = props;

  const displayItems = items.slice(0, maxItems);

  return (
    <div className="space-y-2">
      <div className="text-sm font-semibold">{title}</div>
      <div className="space-y-1">
        {displayItems.length === 0 ? (
          <p className="text-sm text-muted-foreground">No items</p>
        ) : (
          displayItems.map((item) => (
            <div key={item.id} className="p-2 rounded-md bg-muted/50 hover:bg-muted transition-colors">
              <div className="text-sm font-medium">{item.title}</div>
              {item.subtitle && (
                <div className="text-xs text-muted-foreground">{item.subtitle}</div>
              )}
              {item.metadata && (
                <div className="text-xs text-muted-foreground mt-1">{item.metadata}</div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
