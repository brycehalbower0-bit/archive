import { WebSocketServer, WebSocket } from "ws";
import { Server } from "http";
import { parse } from "url";
import type { IncomingMessage } from "http";
import type { RequestHandler } from "express";

interface GameSessionConnection {
  userId: number;
  sessionId: number;
  ws: WebSocket;
}

interface BroadcastMessage {
  type: 'game_state_update' | 'game_completed' | 'hint_received' | 'error';
  sessionId: number;
  data: any;
}

class GameWebSocketManager {
  private wss: WebSocketServer | null = null;
  private connections: Map<number, Set<GameSessionConnection>> = new Map(); // sessionId -> Set of connections
  private userConnections: Map<number, Set<WebSocket>> = new Map(); // userId -> Set of WebSocket connections
  private sessionMiddleware: RequestHandler | null = null;

  initialize(server: Server, sessionMiddleware: RequestHandler): void {
    this.sessionMiddleware = sessionMiddleware;

    this.wss = new WebSocketServer({
      server,
      path: '/ws',
      verifyClient: (info: { origin: string; secure: boolean; req: IncomingMessage }, callback) => {
        // Origin check
        if (process.env.NODE_ENV === 'production') {
          const origin = info.origin;
          const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || [];
          if (allowedOrigins.length > 0 && !allowedOrigins.includes(origin)) {
            callback(false, 403, 'Forbidden');
            return;
          }
        }
        // Authenticate via session cookie — reject before the WS handshake
        // completes so unauthenticated clients never reach the connection handler.
        sessionMiddleware(info.req as any, {} as any, (err) => {
          if (err) {
            callback(false, 500, 'Session error');
            return;
          }
          const userId = (info.req as any).session?.userId;
          if (!userId) {
            callback(false, 401, 'Unauthorized');
            return;
          }
          callback(true);
        });
      },
    });

    this.wss.on('connection', (ws: WebSocket, req: IncomingMessage) => {
      this.handleConnection(ws, req);
    });

    console.log('[WEBSOCKET] WebSocket server initialized on /ws');
  }

  private handleConnection(ws: WebSocket, req: IncomingMessage): void {
    // userId is taken from the verified session (populated by verifyClient),
    // never from untrusted query params.
    const userId: number = (req as any).session?.userId;
    if (!userId) {
      // Should not reach here — verifyClient already rejected unauthenticated
      // connections — but guard defensively.
      ws.close(1008, 'Unauthorized');
      return;
    }

    // sessionId here is the *game* session ID, not the express session ID.
    // The client supplies it so the server knows which game session to subscribe to.
    const parsedUrl = parse(req.url || '', true);
    const sessionId = parsedUrl.query.sessionId ? Number(parsedUrl.query.sessionId) : null;

    if (!sessionId || isNaN(sessionId)) {
      ws.close(1008, 'Invalid session ID');
      return;
    }

    const connection: GameSessionConnection = {
      userId,
      sessionId,
      ws,
    };

    // Add to session connections
    if (!this.connections.has(sessionId)) {
      this.connections.set(sessionId, new Set());
    }
    this.connections.get(sessionId)!.add(connection);

    // Add to user connections
    if (!this.userConnections.has(userId)) {
      this.userConnections.set(userId, new Set());
    }
    this.userConnections.get(userId)!.add(ws);

    console.log(`[WEBSOCKET] Client connected: userId=${userId}, sessionId=${sessionId}`);

    // Send welcome message
    ws.send(JSON.stringify({
      type: 'connected',
      sessionId,
      message: 'Connected to game session',
    }));

    // Handle messages from client
    ws.on('message', (data: Buffer) => {
      try {
        const message = JSON.parse(data.toString());
        this.handleClientMessage(ws, sessionId, userId, message);
      } catch (error) {
        console.error('[WEBSOCKET] Error parsing message:', error);
        ws.send(JSON.stringify({
          type: 'error',
          message: 'Invalid message format',
        }));
      }
    });

    // Handle disconnection
    ws.on('close', () => {
      this.handleDisconnection(sessionId, userId, ws);
    });

    ws.on('error', (error: Error) => {
      console.error(`[WEBSOCKET] Error for session ${sessionId}:`, error);
      this.handleDisconnection(sessionId, userId, ws);
    });
  }

  private handleClientMessage(ws: WebSocket, sessionId: number, userId: number, message: any): void {
    switch (message.type) {
      case 'ping':
        ws.send(JSON.stringify({ type: 'pong' }));
        break;
      case 'subscribe':
        // Already subscribed on connection, just confirm
        ws.send(JSON.stringify({
          type: 'subscribed',
          sessionId,
        }));
        break;
      default:
        console.warn(`[WEBSOCKET] Unknown message type: ${message.type}`);
    }
  }

  private handleDisconnection(sessionId: number, userId: number, ws: WebSocket): void {
    // Remove from session connections
    const sessionConnections = this.connections.get(sessionId);
    if (sessionConnections) {
      // Convert Set to Array for iteration compatibility
      const connectionsArray = Array.from(sessionConnections);
      for (const conn of connectionsArray) {
        if (conn.ws === ws) {
          sessionConnections.delete(conn);
          break;
        }
      }
      if (sessionConnections.size === 0) {
        this.connections.delete(sessionId);
      }
    }

    // Remove from user connections
    const userWsConnections = this.userConnections.get(userId);
    if (userWsConnections) {
      userWsConnections.delete(ws);
      if (userWsConnections.size === 0) {
        this.userConnections.delete(userId);
      }
    }

    console.log(`[WEBSOCKET] Client disconnected: userId=${userId}, sessionId=${sessionId}`);
  }

  /**
   * Broadcast game state update to all clients subscribed to a session
   */
  broadcastGameStateUpdate(sessionId: number, data: any): void {
    const connections = this.connections.get(sessionId);
    if (!connections || connections.size === 0) {
      return;
    }

    const message: BroadcastMessage = {
      type: 'game_state_update',
      sessionId,
      data,
    };

    const messageStr = JSON.stringify(message);
    let sentCount = 0;

    // Convert Set to Array for iteration compatibility
    const connectionsArray = Array.from(connections);
    for (const conn of connectionsArray) {
      if (conn.ws.readyState === WebSocket.OPEN) {
        try {
          conn.ws.send(messageStr);
          sentCount++;
        } catch (error) {
          console.error(`[WEBSOCKET] Error sending to client ${conn.userId}:`, error);
        }
      }
    }

    if (sentCount > 0) {
      console.log(`[WEBSOCKET] Broadcasted game state update to ${sentCount} client(s) for session ${sessionId}`);
    }
  }

  /**
   * Broadcast game completion to all clients subscribed to a session
   */
  broadcastGameCompleted(sessionId: number, data: { won: boolean; attempts: number; duration?: number | null }): void {
    const connections = this.connections.get(sessionId);
    if (!connections || connections.size === 0) {
      return;
    }

    const message: BroadcastMessage = {
      type: 'game_completed',
      sessionId,
      data,
    };

    const messageStr = JSON.stringify(message);
    let sentCount = 0;

    for (const conn of Array.from(connections)) {
      if (conn.ws.readyState === WebSocket.OPEN) {
        try {
          conn.ws.send(messageStr);
          sentCount++;
        } catch (error) {
          console.error(`[WEBSOCKET] Error sending completion to client ${conn.userId}:`, error);
        }
      }
    }

    if (sentCount > 0) {
      console.log(`[WEBSOCKET] Broadcasted game completion to ${sentCount} client(s) for session ${sessionId}`);
    }
  }

  /**
   * Send hint to a specific user
   */
  sendHint(userId: number, sessionId: number, hint: any): void {
    const connections = this.connections.get(sessionId);
    if (!connections) {
      return;
    }

    const message = {
      type: 'hint_received',
      sessionId,
      data: { hint },
    };

    const messageStr = JSON.stringify(message);

    // Convert Set to Array for iteration compatibility
    const connectionsArray = Array.from(connections);
    for (const conn of connectionsArray) {
      if (conn.userId === userId && conn.ws.readyState === WebSocket.OPEN) {
        try {
          conn.ws.send(messageStr);
          console.log(`[WEBSOCKET] Sent hint to user ${userId} for session ${sessionId}`);
          return;
        } catch (error) {
          console.error(`[WEBSOCKET] Error sending hint to user ${userId}:`, error);
        }
      }
    }
  }

  /**
   * Get connection count for a session (for debugging)
   */
  getConnectionCount(sessionId: number): number {
    return this.connections.get(sessionId)?.size || 0;
  }

  /**
   * Get total connection count (for debugging)
   */
  getTotalConnectionCount(): number {
    let total = 0;
    // Convert Map values to Array for iteration compatibility
    const connectionSets = Array.from(this.connections.values());
    for (const connections of connectionSets) {
      total += connections.size;
    }
    return total;
  }

  /**
   * Close all connections (for graceful shutdown)
   */
  close(): void {
    if (this.wss) {
      this.wss.close(() => {
        console.log('[WEBSOCKET] WebSocket server closed');
      });
    }
    this.connections.clear();
    this.userConnections.clear();
  }
}

export const gameWebSocketManager = new GameWebSocketManager();
