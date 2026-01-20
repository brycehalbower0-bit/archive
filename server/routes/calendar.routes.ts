import type { Express } from "express";
import { api } from "@shared/routes";
import { z } from "zod";
import { storage } from "../storage";
import { requireAuth, createAuditLog, asyncHandler, validateIdParam, requireToolPermission } from "./helpers";

export function registerCalendarRoutes(app: Express): void {
// Todo List Routes
app.get('/api/todos', requireAuth, requireToolPermission("tool:todo"), asyncHandler('GET_TODOS', async (req, res) => {
  const userId = req.session.userId!;
  const todos = await storage.getTodos(userId);
  res.json(todos);
}));

app.post('/api/todos', requireAuth, requireToolPermission("tool:todo"), asyncHandler('CREATE_TODO', async (req, res) => {
  const userId = req.session.userId!;
  const input = z.object({
    title: z.string().min(1),
    description: z.string().nullable().optional(),
    priority: z.enum(['low', 'medium', 'high']).default('medium'),
    dueDate: z.string().nullable().optional(),
    completed: z.boolean().default(false),
  }).parse(req.body);
  const todo = await storage.createTodo(userId, {
    ...input,
    completed: input.completed ?? false,
    priority: input.priority ?? 'medium',
  });
  await createAuditLog(userId, 'create', 'todo', todo.id, { title: todo.title }, req);
  res.status(201).json(todo);
}));

app.put('/api/todos/:id', requireAuth, requireToolPermission("tool:todo"), asyncHandler('UPDATE_TODO', async (req, res) => {
  const userId = req.session.userId!;
  const todoId = validateIdParam(req, res, 'id');
  if (todoId === null) return;
  const todo = await storage.getTodo(todoId);
  if (!todo) {
    return res.status(404).json({ message: 'Todo not found' });
  }
  if (todo.userId !== userId) {
    return res.status(403).json({ message: 'Access denied' });
  }
  const input = z.object({
    title: z.string().min(1).optional(),
    description: z.string().nullable().optional(),
    priority: z.enum(['low', 'medium', 'high']).optional(),
    dueDate: z.string().nullable().optional(),
    completed: z.boolean().optional(),
  }).parse(req.body);
  const updated = await storage.updateTodo(todoId, input);
  await createAuditLog(userId, 'update', 'todo', todoId, input, req);
  res.json(updated);
}));

app.delete('/api/todos/:id', requireAuth, requireToolPermission("tool:todo"), asyncHandler('DELETE_TODO', async (req, res) => {
  const userId = req.session.userId!;
  const todoId = validateIdParam(req, res, 'id');
  if (todoId === null) return;
  const todo = await storage.getTodo(todoId);
  if (!todo) {
    return res.status(404).json({ message: 'Todo not found' });
  }
  if (todo.userId !== userId) {
    return res.status(403).json({ message: 'Access denied' });
  }
  await storage.deleteTodo(todoId);
  await createAuditLog(userId, 'delete', 'todo', todoId, { title: todo.title }, req);
  res.status(204).send();
}));

// Calendar Events Routes
app.get('/api/calendar/events', requireAuth, requireToolPermission("tool:calendar"), asyncHandler('GET_CALENDAR_EVENTS', async (req, res) => {
  const userId = req.session.userId!;
  const filters = {
    startDate: req.query.startDate as string | undefined,
    endDate: req.query.endDate as string | undefined,
  };
  const events = await storage.getCalendarEvents(userId, filters);
  res.json(events);
}));

app.post('/api/calendar/events', requireAuth, requireToolPermission("tool:calendar"), asyncHandler('CREATE_CALENDAR_EVENT', async (req, res) => {
  const userId = req.session.userId!;
  const input = z.object({
    title: z.string().min(1),
    description: z.string().nullable().optional(),
    date: z.string(),
    time: z.string().nullable().optional(),
  }).parse(req.body);
  const event = await storage.createCalendarEvent(userId, input);
  await createAuditLog(userId, 'create', 'calendarEvent', event.id, { title: event.title }, req);
  res.status(201).json(event);
}));

app.put('/api/calendar/events/:id', requireAuth, requireToolPermission("tool:calendar"), asyncHandler('UPDATE_CALENDAR_EVENT', async (req, res) => {
  const userId = req.session.userId!;
  const eventId = validateIdParam(req, res, 'id');
  if (eventId === null) return;
  const event = await storage.getCalendarEvent(eventId);
  if (!event) {
    return res.status(404).json({ message: 'Calendar event not found' });
  }
  if (event.userId !== userId) {
    return res.status(403).json({ message: 'Access denied' });
  }
  const input = z.object({
    title: z.string().min(1).optional(),
    description: z.string().nullable().optional(),
    date: z.string().optional(),
    time: z.string().nullable().optional(),
  }).parse(req.body);
  const updated = await storage.updateCalendarEvent(eventId, input);
  await createAuditLog(userId, 'update', 'calendarEvent', eventId, input, req);
  res.json(updated);
}));

app.delete('/api/calendar/events/:id', requireAuth, requireToolPermission("tool:calendar"), asyncHandler('DELETE_CALENDAR_EVENT', async (req, res) => {
  const userId = req.session.userId!;
  const eventId = validateIdParam(req, res, 'id');
  if (eventId === null) return;
  const event = await storage.getCalendarEvent(eventId);
  if (!event) {
    return res.status(404).json({ message: 'Calendar event not found' });
  }
  if (event.userId !== userId) {
    return res.status(403).json({ message: 'Access denied' });
  }
  await storage.deleteCalendarEvent(eventId);
  await createAuditLog(userId, 'delete', 'calendarEvent', eventId, { title: event.title }, req);
  res.status(204).send();
}));

}