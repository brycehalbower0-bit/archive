import type { WidgetProps } from '@/lib/widgets/types';
import './ListWidget.css';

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
    <div className="list-widget">
      <div className="list-widget__title">{title}</div>
      <div className="list-widget__items">
        {displayItems.length === 0 ? (
          <p className="list-widget__empty">No items</p>
        ) : (
          displayItems.map((item) => (
            <div key={item.id} className="list-widget__item">
              <div className="list-widget__item-title">{item.title}</div>
              {item.subtitle && (
                <div className="list-widget__item-subtitle">{item.subtitle}</div>
              )}
              {item.metadata && (
                <div className="list-widget__item-metadata">{item.metadata}</div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
