import type { Item, CreateItemRequest, UpdateItemRequest } from "@shared/schema";
import type { StorageContext } from "./types";

export async function getItems(
  ctx: StorageContext,
  userId: number,
  search?: string
): Promise<Item[]> {
  let items = ctx.data.items.filter(item => item.userId === userId);
  if (search) {
    const q = search.toLowerCase();
    items = items.filter(
      item =>
        item.name.toLowerCase().includes(q) ||
        (item.description?.toLowerCase().includes(q) ?? false) ||
        (item.tags?.some(tag => tag.toLowerCase().includes(q)) ?? false)
    );
  }
  return items;
}

export async function getItem(
  ctx: StorageContext,
  id: number
): Promise<Item | undefined> {
  return ctx.data.items.find(item => item.id === id);
}

export async function createItem(
  ctx: StorageContext,
  userId: number,
  insertItem: CreateItemRequest
): Promise<Item> {
  const now = new Date().toISOString();
  const item: Item = {
    id: ctx.data.nextItemId++,
    userId,
    userAssignedId: insertItem.userAssignedId,
    name: insertItem.name,
    description: insertItem.description ?? null,
    tags: insertItem.tags || [],
    quantity: insertItem.quantity || 0,
    condition: insertItem.condition ?? null,
    location: insertItem.location ?? null,
    imageUrl: insertItem.imageUrl ?? null,
    replenishmentLink: insertItem.replenishmentLink ?? null,
    acquiredAt: insertItem.acquiredAt ?? null,
    disposedAt: insertItem.disposedAt ?? null,
    createdAt: now,
    updatedAt: now,
  };
  ctx.data.items.push(item);
  await ctx.forceSave();
  return item;
}

export async function updateItem(
  ctx: StorageContext,
  id: number,
  updates: UpdateItemRequest
): Promise<Item> {
  const index = ctx.data.items.findIndex(item => item.id === id);
  if (index === -1) {
    throw new Error(`Item with id ${id} not found`);
  }
  const existing = ctx.data.items[index];
  const updated: Item = {
    ...existing,
    ...updates,
    id,
    userId: existing.userId,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
  };
  ctx.data.items[index] = updated;
  await ctx.forceSave();
  return updated;
}

export async function deleteItem(ctx: StorageContext, id: number): Promise<void> {
  const index = ctx.data.items.findIndex(item => item.id === id);
  if (index === -1) {
    throw new Error(`Item with id ${id} not found`);
  }
  ctx.data.items.splice(index, 1);
  await ctx.forceSave();
}
