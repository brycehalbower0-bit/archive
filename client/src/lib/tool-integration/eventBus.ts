/**
 * Event Bus for Cross-Tool Communication
 * 
 * Allows different tools to communicate and share data in real-time.
 * Uses a simple pub/sub pattern for decoupled communication.
 */

export type ToolId = 'budget' | 'inventory' | 'calendar' | 'todo' | 'games' | 'stats';

export interface ToolEvent {
  type: string;
  toolId: ToolId;
  payload?: unknown;
  timestamp: number;
}

export type EventHandler = (event: ToolEvent) => void | Promise<void>;

class EventBus {
  private handlers: Map<string, Set<EventHandler>> = new Map();
  private history: ToolEvent[] = [];
  private maxHistorySize = 100;

  /**
   * Subscribe to events of a specific type
   */
  subscribe(eventType: string, handler: EventHandler): () => void {
    if (!this.handlers.has(eventType)) {
      this.handlers.set(eventType, new Set());
    }
    this.handlers.get(eventType)!.add(handler);

    // Return unsubscribe function
    return () => {
      const handlers = this.handlers.get(eventType);
      if (handlers) {
        handlers.delete(handler);
        if (handlers.size === 0) {
          this.handlers.delete(eventType);
        }
      }
    };
  }

  /**
   * Subscribe to all events from a specific tool
   */
  subscribeToTool(toolId: ToolId, handler: EventHandler): () => void {
    return this.subscribe(`tool:${toolId}:*`, (event) => {
      if (event.toolId === toolId) {
        handler(event);
      }
    });
  }

  /**
   * Emit an event
   */
  async emit(eventType: string, toolId: ToolId, payload?: unknown): Promise<void> {
    const event: ToolEvent = {
      type: eventType,
      toolId,
      payload,
      timestamp: Date.now(),
    };

    // Add to history
    this.history.push(event);
    if (this.history.length > this.maxHistorySize) {
      this.history.shift();
    }

    // Notify specific handlers
    const handlers = this.handlers.get(eventType);
    if (handlers) {
      await Promise.all(
        Array.from(handlers).map(handler => {
          try {
            return handler(event);
          } catch (err) {
            console.error(`Error in event handler for ${eventType}:`, err);
            return Promise.resolve();
          }
        })
      );
    }

    // Notify wildcard tool handlers
    const toolHandlers = this.handlers.get(`tool:${toolId}:*`);
    if (toolHandlers) {
      await Promise.all(
        Array.from(toolHandlers).map(handler => {
          try {
            return handler(event);
          } catch (err) {
            console.error(`Error in tool event handler for ${toolId}:`, err);
            return Promise.resolve();
          }
        })
      );
    }

    // Notify all-event handlers
    const allHandlers = this.handlers.get('*');
    if (allHandlers) {
      await Promise.all(
        Array.from(allHandlers).map(handler => {
          try {
            return handler(event);
          } catch (err) {
            console.error('Error in all-event handler:', err);
            return Promise.resolve();
          }
        })
      );
    }
  }

  /**
   * Get event history (useful for debugging or replay)
   */
  getHistory(filter?: { toolId?: ToolId; eventType?: string; limit?: number }): ToolEvent[] {
    let filtered = [...this.history];

    if (filter?.toolId) {
      filtered = filtered.filter(e => e.toolId === filter.toolId);
    }

    if (filter?.eventType) {
      filtered = filtered.filter(e => e.type === filter.eventType);
    }

    if (filter?.limit) {
      filtered = filtered.slice(-filter.limit);
    }

    return filtered;
  }

  /**
   * Clear event history
   */
  clearHistory(): void {
    this.history = [];
  }

  /**
   * Remove all event handlers (useful for cleanup)
   */
  clear(): void {
    this.handlers.clear();
    this.history = [];
  }
}

// Singleton instance
export const eventBus = new EventBus();

// Common event types for different tools
export const EventTypes = {
  // Calendar events
  CALENDAR_EVENT_CREATED: 'calendar:event:created',
  CALENDAR_EVENT_UPDATED: 'calendar:event:updated',
  CALENDAR_EVENT_DELETED: 'calendar:event:deleted',

  // Todo events
  TODO_CREATED: 'todo:created',
  TODO_UPDATED: 'todo:updated',
  TODO_COMPLETED: 'todo:completed',
  TODO_DELETED: 'todo:deleted',
  TODO_DUE_DATE_CHANGED: 'todo:dueDateChanged',

  // Budget events
  TRANSACTION_CREATED: 'budget:transaction:created',
  TRANSACTION_UPDATED: 'budget:transaction:updated',
  TRANSACTION_DELETED: 'budget:transaction:deleted',
  ACCOUNT_UPDATED: 'budget:account:updated',

  // Game events
  GAME_STARTED: 'games:started',
  GAME_COMPLETED: 'games:completed',
  GAME_STATS_UPDATED: 'games:stats:updated',

  // Data sync events
  DATA_SYNCED: 'data:synced',
  DATA_CHANGED: 'data:changed',
} as const;

/**
 * Helper function to create typed event payloads
 */
export function createEvent<T>(type: string, toolId: ToolId, payload: T): ToolEvent {
  return {
    type,
    toolId,
    payload,
    timestamp: Date.now(),
  };
}
