import type {
  CalendarEvent,
  CreateCalendarEventRequest,
  UpdateCalendarEventRequest,
} from "@shared/schema";
import type { StorageContext } from "./types";

export async function getCalendarEvents(
  ctx: StorageContext,
  userId: number,
  filters?: { startDate?: string; endDate?: string }
): Promise<CalendarEvent[]> {
  let events = ctx.data.calendarEvents.filter(event => event.userId === userId);

  if (filters?.startDate) {
    events = events.filter(event => event.date >= filters.startDate!);
  }
  if (filters?.endDate) {
    events = events.filter(event => event.date <= filters.endDate!);
  }

  events.sort((a, b) => a.date.localeCompare(b.date));
  return events;
}

export async function getCalendarEvent(
  ctx: StorageContext,
  id: number
): Promise<CalendarEvent | undefined> {
  return ctx.data.calendarEvents.find(event => event.id === id);
}

export async function createCalendarEvent(
  ctx: StorageContext,
  userId: number,
  event: CreateCalendarEventRequest
): Promise<CalendarEvent> {
  const now = new Date().toISOString();
  const newEvent: CalendarEvent = {
    id: ctx.data.nextCalendarEventId++,
    userId,
    title: event.title,
    description: event.description ?? null,
    date: event.date,
    time: event.time ?? null,
    createdAt: now,
    updatedAt: now,
  };
  ctx.data.calendarEvents.push(newEvent);
  await ctx.forceSave();
  return newEvent;
}

export async function updateCalendarEvent(
  ctx: StorageContext,
  id: number,
  updates: UpdateCalendarEventRequest
): Promise<CalendarEvent> {
  const index = ctx.data.calendarEvents.findIndex(event => event.id === id);
  if (index === -1) {
    throw new Error(`Calendar event with id ${id} not found`);
  }
  const existing = ctx.data.calendarEvents[index];
  const updated: CalendarEvent = {
    ...existing,
    ...updates,
    id,
    userId: existing.userId,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
  };
  ctx.data.calendarEvents[index] = updated;
  await ctx.forceSave();
  return updated;
}

export async function deleteCalendarEvent(
  ctx: StorageContext,
  id: number
): Promise<void> {
  const index = ctx.data.calendarEvents.findIndex(event => event.id === id);
  if (index === -1) {
    throw new Error(`Calendar event with id ${id} not found`);
  }
  ctx.data.calendarEvents.splice(index, 1);
  await ctx.forceSave();
}
