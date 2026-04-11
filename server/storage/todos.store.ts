import type { Todo, CreateTodoRequest, UpdateTodoRequest } from "@shared/schema";
import type { StorageContext } from "./types";

export async function getTodos(ctx: StorageContext, userId: number): Promise<Todo[]> {
  return ctx.data.todos.filter(todo => todo.userId === userId);
}

export async function getTodo(
  ctx: StorageContext,
  id: number
): Promise<Todo | undefined> {
  return ctx.data.todos.find(todo => todo.id === id);
}

export async function createTodo(
  ctx: StorageContext,
  userId: number,
  todo: CreateTodoRequest
): Promise<Todo> {
  const now = new Date().toISOString();
  const newTodo: Todo = {
    id: ctx.data.nextTodoId++,
    userId,
    title: todo.title,
    description: todo.description ?? null,
    completed: todo.completed ?? false,
    priority: todo.priority ?? "medium",
    dueDate: todo.dueDate ?? null,
    createdAt: now,
    updatedAt: now,
  };
  ctx.data.todos.push(newTodo);
  await ctx.forceSave();
  return newTodo;
}

export async function updateTodo(
  ctx: StorageContext,
  id: number,
  updates: UpdateTodoRequest
): Promise<Todo> {
  const index = ctx.data.todos.findIndex(todo => todo.id === id);
  if (index === -1) {
    throw new Error(`Todo with id ${id} not found`);
  }
  const existing = ctx.data.todos[index];
  const updated: Todo = {
    ...existing,
    ...updates,
    id,
    userId: existing.userId,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
  };
  ctx.data.todos[index] = updated;
  await ctx.forceSave();
  return updated;
}

export async function deleteTodo(ctx: StorageContext, id: number): Promise<void> {
  const index = ctx.data.todos.findIndex(todo => todo.id === id);
  if (index === -1) {
    throw new Error(`Todo with id ${id} not found`);
  }
  ctx.data.todos.splice(index, 1);
  await ctx.forceSave();
}
