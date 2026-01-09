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
  language: "en" | "de" | "es";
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

// Finance/Budgeting schemas
export interface Account {
  id: number;
  userId: number;
  name: string;
  balance: number;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: number;
  userId: number;
  name: string;
  createdAt: string;
}

export interface SubCategory {
  id: number;
  userId: number;
  categoryId: number;
  name: string;
  createdAt: string;
}

export interface Transaction {
  id: number;
  userId: number;
  accountId: number;
  amount: number; // Negative for expenses, positive for income
  description: string;
  categoryId: number | null;
  subCategoryId: number | null;
  date: string;
  createdAt: string;
  updatedAt: string;
}

export interface RecurringTransaction {
  id: number;
  userId: number;
  accountId: number;
  amount: number; // Negative for expenses, positive for income
  description: string;
  categoryId: number | null;
  subCategoryId: number | null;
  frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
  startDate: string;
  endDate: string | null; // null for indefinite
  nextDueDate: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export const insertAccountSchema = z.object({
  name: z.string().min(1),
  balance: z.number(),
});

export const updateAccountSchema = z.object({
  name: z.string().min(1).optional(),
  balance: z.number().optional(),
});

export const insertCategorySchema = z.object({
  name: z.string().min(1),
});

export const insertSubCategorySchema = z.object({
  categoryId: z.number().int().min(1),
  name: z.string().min(1),
});

export const insertTransactionSchema = z.object({
  accountId: z.number().int().min(1),
  amount: z.number(),
  description: z.string().min(1),
  categoryId: z.number().int().nullable().optional(),
  subCategoryId: z.number().int().nullable().optional(),
  date: z.string(),
});

export const updateTransactionSchema = z.object({
  accountId: z.number().int().min(1).optional(),
  amount: z.number().optional(),
  description: z.string().min(1).optional(),
  categoryId: z.number().int().nullable().optional(),
  subCategoryId: z.number().int().nullable().optional(),
  date: z.string().optional(),
});

export const insertRecurringTransactionSchema = z.object({
  accountId: z.number().int().min(1),
  amount: z.number(),
  description: z.string().min(1),
  categoryId: z.number().int().nullable().optional(),
  subCategoryId: z.number().int().nullable().optional(),
  frequency: z.enum(['daily', 'weekly', 'monthly', 'yearly']),
  startDate: z.string(),
  endDate: z.string().nullable().optional(),
  nextDueDate: z.string(),
  isActive: z.boolean().default(true),
});

export const updateRecurringTransactionSchema = z.object({
  accountId: z.number().int().min(1).optional(),
  amount: z.number().optional(),
  description: z.string().min(1).optional(),
  categoryId: z.number().int().nullable().optional(),
  subCategoryId: z.number().int().nullable().optional(),
  frequency: z.enum(['daily', 'weekly', 'monthly', 'yearly']).optional(),
  startDate: z.string().optional(),
  endDate: z.string().nullable().optional(),
  nextDueDate: z.string().optional(),
  isActive: z.boolean().optional(),
});

// Todo List schemas
export interface Todo {
  id: number;
  userId: number;
  title: string;
  description: string | null;
  completed: boolean;
  priority: 'low' | 'medium' | 'high';
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export const insertTodoSchema = z.object({
  title: z.string().min(1),
  description: z.string().nullable().optional(),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
  dueDate: z.string().nullable().optional(),
  completed: z.boolean().default(false),
});

export const updateTodoSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().nullable().optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  dueDate: z.string().nullable().optional(),
  completed: z.boolean().optional(),
});

// Calendar Event schemas
export interface CalendarEvent {
  id: number;
  userId: number;
  title: string;
  description: string | null;
  date: string; // ISO date string (YYYY-MM-DD)
  time: string | null; // Time string (HH:MM format)
  createdAt: string;
  updatedAt: string;
}

export const insertCalendarEventSchema = z.object({
  title: z.string().min(1),
  description: z.string().nullable().optional(),
  date: z.string(), // ISO date string
  time: z.string().nullable().optional(), // Time string
});

export const updateCalendarEventSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().nullable().optional(),
  date: z.string().optional(),
  time: z.string().nullable().optional(),
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type LoginRequest = z.infer<typeof loginSchema>;
export type InsertItem = z.infer<typeof insertItemSchema>;
export type CreateItemRequest = InsertItem;
export type UpdateItemRequest = z.infer<typeof updateItemSchema>;
export type CreateAccountRequest = z.infer<typeof insertAccountSchema>;
export type UpdateAccountRequest = z.infer<typeof updateAccountSchema>;
export type CreateCategoryRequest = z.infer<typeof insertCategorySchema>;
export type CreateSubCategoryRequest = z.infer<typeof insertSubCategorySchema>;
export type CreateTransactionRequest = z.infer<typeof insertTransactionSchema>;
export type UpdateTransactionRequest = z.infer<typeof updateTransactionSchema>;
export type CreateRecurringTransactionRequest = z.infer<typeof insertRecurringTransactionSchema>;
export type UpdateRecurringTransactionRequest = z.infer<typeof updateRecurringTransactionSchema>;
export type CreateTodoRequest = z.infer<typeof insertTodoSchema>;
export type UpdateTodoRequest = z.infer<typeof updateTodoSchema>;
export type CreateCalendarEventRequest = z.infer<typeof insertCalendarEventSchema>;
export type UpdateCalendarEventRequest = z.infer<typeof updateCalendarEventSchema>;