import { useEffect, useRef, useState, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";

interface WebSocketMessage {
  type: 'connected' | 'game_state_update' | 'game_completed' | 'hint_received' | 'error' | 'pong' | 'subscribed';
  sessionId?: number;
  data?: any;
  message?: string;
}

interface UseWebSocketOptions {
  sessionId: number | null;
  enabled?: boolean;
  onMessage?: (message: WebSocketMessage) => void;
  onGameStateUpdate?: (data: any) => void;
  onGameCompleted?: (data: { won: boolean; attempts: number; duration?: number | null }) => void;
  onHintReceived?: (hint: any) => void;
  onError?: (error: Error) => void;
  onConnect?: () => void;
  onDisconnect?: () => void;
}

export function useWebSocket({
  sessionId,
  enabled = true,
  onMessage,
  onGameStateUpdate,
  onGameCompleted,
  onHintReceived,
  onError,
  onConnect,
  onDisconnect,
}: UseWebSocketOptions) {
  const { user } = useAuth();
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const pingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState<Error | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const maxReconnectAttempts = 5;

  const connect = useCallback(() => {
    if (!enabled || !sessionId || !user || wsRef.current?.readyState === WebSocket.OPEN) {
      return;
    }

    // Clean up existing connection
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }

    try {
      // Build WebSocket URL
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const host = window.location.host;
      const wsUrl = `${protocol}//${host}/ws?sessionId=${sessionId}&userId=${user.id}`;

      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('[WEBSOCKET] Connected to game session', sessionId);
        setIsConnected(true);
        setConnectionError(null);
        reconnectAttemptsRef.current = 0;
        
        // Send subscription message
        ws.send(JSON.stringify({ type: 'subscribe', sessionId }));
        
        // Start ping interval (keep-alive)
        if (pingIntervalRef.current) {
          clearInterval(pingIntervalRef.current);
        }
        pingIntervalRef.current = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'ping' }));
          }
        }, 30000); // Ping every 30 seconds
        
        onConnect?.();
      };

      ws.onmessage = (event: MessageEvent) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data);
          
          // Handle message types
          switch (message.type) {
            case 'connected':
            case 'subscribed':
              console.log('[WEBSOCKET]', message.message || 'Subscribed to session');
              break;
            case 'game_state_update':
              console.log('[WEBSOCKET] Game state update received');
              onGameStateUpdate?.(message.data);
              break;
            case 'game_completed':
              console.log('[WEBSOCKET] Game completion received');
              onGameCompleted?.(message.data);
              break;
            case 'hint_received':
              console.log('[WEBSOCKET] Hint received');
              onHintReceived?.(message.data?.hint);
              break;
            case 'error':
              console.error('[WEBSOCKET] Error:', message.message);
              setConnectionError(new Error(message.message || 'WebSocket error'));
              onError?.(new Error(message.message || 'WebSocket error'));
              break;
            case 'pong':
              // Keep-alive response, no action needed
              break;
            default:
              console.warn('[WEBSOCKET] Unknown message type:', message.type);
          }
          
          // Call generic onMessage handler
          onMessage?.(message);
        } catch (error) {
          console.error('[WEBSOCKET] Error parsing message:', error);
          setConnectionError(error instanceof Error ? error : new Error('Failed to parse message'));
          onError?.(error instanceof Error ? error : new Error('Failed to parse message'));
        }
      };

      ws.onerror = (error: Event) => {
        console.error('[WEBSOCKET] WebSocket error:', error);
        const wsError = new Error('WebSocket connection error');
        setConnectionError(wsError);
        onError?.(wsError);
      };

      ws.onclose = (event: CloseEvent) => {
        console.log('[WEBSOCKET] Disconnected from game session', sessionId, event.code, event.reason);
        setIsConnected(false);
        
        // Clear ping interval
        if (pingIntervalRef.current) {
          clearInterval(pingIntervalRef.current);
          pingIntervalRef.current = null;
        }
        
        onDisconnect?.();
        
        // Attempt to reconnect if not a normal closure and enabled
        if (enabled && event.code !== 1000 && reconnectAttemptsRef.current < maxReconnectAttempts) {
          const delay = Math.min(1000 * Math.pow(2, reconnectAttemptsRef.current), 30000); // Exponential backoff, max 30s
          reconnectAttemptsRef.current++;
          
          console.log(`[WEBSOCKET] Attempting to reconnect in ${delay}ms (attempt ${reconnectAttemptsRef.current}/${maxReconnectAttempts})`);
          
          reconnectTimeoutRef.current = setTimeout(() => {
            connect();
          }, delay);
        } else if (reconnectAttemptsRef.current >= maxReconnectAttempts) {
          console.error('[WEBSOCKET] Max reconnection attempts reached');
          setConnectionError(new Error('Failed to reconnect after multiple attempts'));
        }
      };
    } catch (error) {
      console.error('[WEBSOCKET] Error creating WebSocket:', error);
      setConnectionError(error instanceof Error ? error : new Error('Failed to create WebSocket connection'));
      onError?.(error instanceof Error ? error : new Error('Failed to create WebSocket connection'));
    }
  }, [sessionId, user, enabled, onMessage, onGameStateUpdate, onGameCompleted, onHintReceived, onError, onConnect, onDisconnect]);

  const disconnect = useCallback(() => {
    // Clear reconnection timeout
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    
    // Clear ping interval
    if (pingIntervalRef.current) {
      clearInterval(pingIntervalRef.current);
      pingIntervalRef.current = null;
    }
    
    // Close WebSocket connection
    if (wsRef.current) {
      wsRef.current.close(1000, 'Client disconnecting');
      wsRef.current = null;
    }
    
    setIsConnected(false);
    reconnectAttemptsRef.current = 0;
  }, []);

  // Connect when sessionId changes or enabled changes
  useEffect(() => {
    if (enabled && sessionId && user) {
      connect();
    } else {
      disconnect();
    }

    // Cleanup on unmount or when dependencies change
    return () => {
      disconnect();
    };
  }, [sessionId, enabled, user?.id]); // Only reconnect if userId changes

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      disconnect();
    };
  }, []);

  return {
    isConnected,
    connectionError,
    connect,
    disconnect,
  };
}
