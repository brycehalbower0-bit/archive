import { promises as fs } from "fs";
import { join } from "path";
import type { Request, Response, NextFunction } from "express";

const DATA_DIR = process.env.DATA_DIR || "/data";
const RATE_LIMIT_FILE = join(DATA_DIR, "rateLimit.json");

interface RateLimitRecord {
  count: number;
  resetTime: number;
}

interface RateLimitData {
  records: Record<string, RateLimitRecord>;
}

class RateLimitStore {
  private data: RateLimitData;
  private saveDebounceTimer: NodeJS.Timeout | null = null;

  constructor() {
    this.data = { records: {} };
    this.initialize();
  }

  private async initialize() {
    try {
      await fs.mkdir(DATA_DIR, { recursive: true });
      
      try {
        const fileContent = await fs.readFile(RATE_LIMIT_FILE, "utf-8");
        this.data = JSON.parse(fileContent);
        // Clean up expired records on load
        this.cleanup();
      } catch (err: any) {
        if (err.code !== "ENOENT") {
          console.error(`[RATE_LIMIT] Error loading data:`, err);
        }
      }

      // Clean up expired records periodically
      setInterval(() => this.cleanup(), 60000); // Every minute
    } catch (err) {
      console.error(`[RATE_LIMIT] Initialization error:`, err);
    }
  }

  private cleanup() {
    const now = Date.now();
    for (const [key, record] of Object.entries(this.data.records)) {
      if (now > record.resetTime) {
        delete this.data.records[key];
      }
    }
    this.debouncedSave();
  }

  private async save() {
    try {
      await fs.writeFile(RATE_LIMIT_FILE, JSON.stringify(this.data, null, 2), "utf-8");
    } catch (err) {
      console.error(`[RATE_LIMIT] Error saving data:`, err);
    }
  }

  private debouncedSave() {
    if (this.saveDebounceTimer) {
      clearTimeout(this.saveDebounceTimer);
    }
    this.saveDebounceTimer = setTimeout(() => {
      this.save().catch(err => console.error("[RATE_LIMIT] Debounced save error:", err));
    }, 1000); // Debounce saves by 1 second for rate limits
  }

  check(key: string, maxRequests: number, windowMs: number): { allowed: boolean; remaining: number; resetTime: number } {
    const now = Date.now();
    const record = this.data.records[key];

    if (!record || now > record.resetTime) {
      // Create new record or reset expired one
      this.data.records[key] = {
        count: 1,
        resetTime: now + windowMs,
      };
      this.debouncedSave();
      return {
        allowed: true,
        remaining: maxRequests - 1,
        resetTime: this.data.records[key].resetTime,
      };
    }

    if (record.count >= maxRequests) {
      return {
        allowed: false,
        remaining: 0,
        resetTime: record.resetTime,
      };
    }

    record.count++;
    this.debouncedSave();
    return {
      allowed: true,
      remaining: maxRequests - record.count,
      resetTime: record.resetTime,
    };
  }
}

const rateLimitStore = new RateLimitStore();

export function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    // Use IP address as the key, with fallback for proxies
    const key = (req.ip || req.socket.remoteAddress || 'unknown').toString();
    const result = rateLimitStore.check(key, maxRequests, windowMs);

    if (!result.allowed) {
      res.setHeader('X-RateLimit-Limit', maxRequests.toString());
      res.setHeader('X-RateLimit-Remaining', '0');
      res.setHeader('X-RateLimit-Reset', new Date(result.resetTime).toISOString());
      return res.status(429).json({ 
        message: 'Too many requests, please try again later',
        retryAfter: Math.ceil((result.resetTime - Date.now()) / 1000),
      });
    }

    res.setHeader('X-RateLimit-Limit', maxRequests.toString());
    res.setHeader('X-RateLimit-Remaining', result.remaining.toString());
    res.setHeader('X-RateLimit-Reset', new Date(result.resetTime).toISOString());
    next();
  };
}