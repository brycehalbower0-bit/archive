import { z } from "zod";

export type UserRole = "admin" | "user" | "tester";

export interface User {
  id: number;
  username: string;
  password: string;
  googleId?: string;
  email?: string;
  role: UserRole;
  createdAt: Date;
}

export interface AuditLog {
  id: number;
  userId: number;
  action: string;
  resource: string;
  resourceId?: number;
  details?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  createdAt: Date;
}

export interface UserPreferences {
  userId: number;
  themeMode: "light" | "dark" | "system";
  uiScale: "small" | "medium" | "large";
  customColors: {
    primary?: string;
    accent?: string;
    background?: string;
  } | null;
}

export interface Item {
  id: number;
  userId: number;
  userAssignedId: string;
  name: string;
  description: string | null;
  tags: string[];
  quantity: number;
  condition: string | null;
  location: string | null;
  imageUrl: string | null;
  replenishmentLink: string | null;
  acquiredAt: string | null;
  disposedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export const insertUserSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
  role: z.enum(["admin", "user", "tester"]).default("user"),
});

export const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

export const insertItemSchema = z.object({
  userAssignedId: z.string().min(1),
  name: z.string().min(1),
  description: z.string().nullable().optional(),
  tags: z.array(z.string()).default([]),
  quantity: z.number().int().min(0).default(0),
  condition: z.string().nullable().optional(),
  location: z.string().nullable().optional(),
  imageUrl: z.string().nullable().optional(),
  replenishmentLink: z.string().url().or(z.literal("")).nullable().optional(),
  acquiredAt: z.string().nullable().optional(),
  disposedAt: z.string().nullable().optional(),
});

export const updateItemSchema = z.object({
  userAssignedId: z.string().min(1).optional(),
  name: z.string().min(1).optional(),
  description: z.string().nullable().optional(),
  tags: z.array(z.string()).optional(),
  quantity: z.number().int().min(0).optional(),
  condition: z.string().nullable().optional(),
  location: z.string().nullable().optional(),
  imageUrl: z.string().nullable().optional(),
  replenishmentLink: z.string().url().or(z.literal("")).nullable().optional(),
  acquiredAt: z.string().nullable().optional(),
  disposedAt: z.string().nullable().optional(),
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type LoginRequest = z.infer<typeof loginSchema>;
export type InsertItem = z.infer<typeof insertItemSchema>;
export type CreateItemRequest = InsertItem;
export type UpdateItemRequest = z.infer<typeof updateItemSchema>;
