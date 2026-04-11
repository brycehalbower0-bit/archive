import { promises as fs } from "fs";
import { join } from "path";
import type { Request, Response, NextFunction } from "express";

import { logger } from './lib/logger';
const DATA_DIR = process.env.DATA_DIR || "/data";
const RATE_LIMIT_FILE = join(DATA_DIR, "rateLimit.json");

interface RateLimitRecord {
  count: number;
  resetTime: number;
}

interface RateLimitData {
  records: Record<string, RateLimitRecord>;
}

/**
 * Rate limit store with persistent storage to /data directory.
 * Uses debounced saves since rate limit data is not critical for durability.
 */
class RateLimitStore {
  private data: RateLimitData;
  private saveDebounceTimer: NodeJS.Timeout | null = null;
  private cleanupInterval: NodeJS.Timeout | null = null;

  constructor() {
    this.data = { records: {} };
    this.initialize();
  }

  private async initialize(): Promise<void> {
    try {
      await fs.mkdir(DATA_DIR, { recursive: true });
      
      try {
        const fileContent = await fs.readFile(RATE_LIMIT_FILE, "utf-8");
        const parsed = JSON.parse(fileContent);
        
        // Validate data structure
        if (parsed && typeof parsed === 'object' && typeof parsed.records === 'object') {
          this.data = parsed;
          // Clean up expired records on load
          this.cleanup();
        } else {
          logger.warn(`[RATE_LIMIT] Invalid data structure, starting fresh`);
          this.data = { records: {} };
        }
      } catch (err: any) {
        if (err.code !== "ENOENT") {
          logger.error(`[RATE_LIMIT] Error loading data:`, err);
        }
        // Start with empty data if file doesn't exist or is corrupted
        this.data = { records: {} };
      }

      // Clean up expired records periodically.
      // Unref so this background timer does not block process exit in tests/scripts.
      this.cleanupInterval = setInterval(() => this.cleanup(), 60000); // Every minute
      this.cleanupInterval.unref();
    } catch (err) {
      logger.error(`[RATE_LIMIT] Initialization error:`, err);
    }
  }

  /**
   * Removes expired rate limit records from memory.
   */
  private cleanup(): void {
    const now = Date.now();
    for (const [key, record] of Object.entries(this.data.records)) {
      if (now > record.resetTime) {
        delete this.data.records[key];
      }
    }
    this.debouncedSave();
  }

  /**
   * Saves rate limit data to disk using atomic writes.
   */
  private async save(): Promise<void> {
    try {
      // Atomic write: write to temp file first, then rename
      const tempFile = `${RATE_LIMIT_FILE}.tmp`;
      const jsonData = JSON.stringify(this.data, null, 2);
      await fs.writeFile(tempFile, jsonData, "utf-8");
      
      // Rename is atomic on most filesystems
      await fs.rename(tempFile, RATE_LIMIT_FILE);
    } catch (err) {
      logger.error(`[RATE_LIMIT] Error saving data:`, err);
      // Try to clean up temp file if it exists
      try {
        await fs.unlink(`${RATE_LIMIT_FILE}.tmp`);
      } catch {
        // Ignore cleanup errors
      }
    }
  }

  /**
   * Debounced save to reduce disk I/O for frequent rate limit checks.
   * Rate limit data is not critical, so debouncing is acceptable.
   */
  private debouncedSave(): void {
    if (this.saveDebounceTimer) {
      clearTimeout(this.saveDebounceTimer);
    }
    this.saveDebounceTimer = setTimeout(() => {
      this.save().catch(err => logger.error("[RATE_LIMIT] Debounced save error:", err));
    }, 1000); // Debounce saves by 1 second for rate limits
    this.saveDebounceTimer.unref();
  }

  /**
   * Checks if a request should be allowed based on rate limits.
   * @returns Object with allowed status, remaining requests, and reset time
   */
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

/**
 * Express middleware for rate limiting.
 * @param maxRequests Maximum number of requests allowed
 * @param windowMs Time window in milliseconds
 */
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