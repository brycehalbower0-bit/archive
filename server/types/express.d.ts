import type { User } from "../../shared/schema";
import type { Session, SessionData } from "express-session";

declare global {
  namespace Express {
    interface Request {
      /** Populated by requireRole / requireAdmin middleware after auth check. */
      user?: User;
    }
  }
}

// express-session mutates IncomingMessage at runtime (including in WebSocket
// upgrade requests). Declare the session property here so websocket.ts can
// access req.session.userId without casting through any.
declare module "http" {
  interface IncomingMessage {
    session: Session & Partial<SessionData>;
  }
}

export {};
