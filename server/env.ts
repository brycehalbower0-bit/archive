import { z } from "zod";
import path from "path";

import { logger } from './lib/logger';
/**
 * Boot-time environment variable validation.
 *
 * Imported for its side effect at the top of server/index.ts so the
 * process fails fast with a clear error before any middleware or route
 * is registered. The exported `env` object is the validated, typed view
 * of process.env — prefer it over reading process.env directly elsewhere
 * in the server so that typos and shape mismatches are caught here.
 */

const optionalString = z
  .string()
  .trim()
  .min(1)
  .optional();

const envSchema = z
  .object({
    NODE_ENV: z
      .enum(["development", "production", "test"])
      .default("development"),

    // Required. Signs session cookies. A missing or weak value means an
    // attacker can forge session cookies wholesale.
    SESSION_SECRET: z
      .string({ required_error: "SESSION_SECRET is required" })
      .min(
        16,
        "SESSION_SECRET must be at least 16 characters so the signing key is not trivially guessable",
      ),

    // Optional — server/storage/types.ts picks a sensible default
    // (/data in production, ./data in development). If set, it must be
    // an absolute path in production.
    DATA_DIR: optionalString,

    // Optional — must be a valid http/https absolute URL if present.
    // OAuth flows refuse to start without it.
    FRONTEND_URL: optionalString.refine(
      (v) => {
        if (!v) return true;
        try {
          const u = new URL(v);
          return u.protocol === "http:" || u.protocol === "https:";
        } catch {
          return false;
        }
      },
      { message: "FRONTEND_URL must be a valid http/https URL" },
    ),

    GOOGLE_CLIENT_ID: optionalString,
    GOOGLE_CLIENT_SECRET: optionalString,

    ALLOWED_ORIGINS: optionalString,

    PORT: z
      .string()
      .optional()
      .refine((v) => v === undefined || /^\d+$/.test(v), {
        message: "PORT must be a positive integer if set",
      }),
  })
  // Google OAuth variables are a bundle: either all of
  // GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and FRONTEND_URL are set,
  // or none are. A partial configuration silently breaks the OAuth
  // flow at runtime, which is exactly what we want to catch at boot.
  .superRefine((env, ctx) => {
    if (env.NODE_ENV === "production" && env.DATA_DIR && !path.isAbsolute(env.DATA_DIR)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["DATA_DIR"],
        message:
          "DATA_DIR must be an absolute path in production to avoid ambiguity about where data is written",
      });
    }
  })
  .superRefine((env, ctx) => {
    const googleSet = Boolean(env.GOOGLE_CLIENT_ID || env.GOOGLE_CLIENT_SECRET);
    if (googleSet) {
      if (!env.GOOGLE_CLIENT_ID) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["GOOGLE_CLIENT_ID"],
          message:
            "GOOGLE_CLIENT_ID is required when any GOOGLE_* variable is set",
        });
      }
      if (!env.GOOGLE_CLIENT_SECRET) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["GOOGLE_CLIENT_SECRET"],
          message:
            "GOOGLE_CLIENT_SECRET is required when any GOOGLE_* variable is set",
        });
      }
      if (!env.FRONTEND_URL) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["FRONTEND_URL"],
          message:
            "FRONTEND_URL is required when Google OAuth is configured; it is used to build the redirect_uri",
        });
      }
    }
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  logger.error("[FATAL] Environment validation failed:");
  for (const issue of parsed.error.issues) {
    logger.error(`  - ${issue.path.join(".") || "(root)"}: ${issue.message}`);
  }
  process.exit(1);
}

export const env = parsed.data;
export type Env = typeof env;
