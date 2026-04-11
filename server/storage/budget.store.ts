import type {
  Account,
  Category,
  SubCategory,
  Transaction,
  RecurringTransaction,
  CreateAccountRequest,
  UpdateAccountRequest,
  CreateCategoryRequest,
  CreateSubCategoryRequest,
  CreateTransactionRequest,
  UpdateTransactionRequest,
  CreateRecurringTransactionRequest,
  UpdateRecurringTransactionRequest,
} from "@shared/schema";
import type { StorageContext } from "./types";
import { getUserPreferences } from "./users.store";
import { initializeDefaultCategories } from "./users.store";

// ==================== Accounts ====================

export async function getAccounts(
  ctx: StorageContext,
  userId: number
): Promise<Account[]> {
  return ctx.data.accounts.filter(account => account.userId === userId);
}

export async function getAccount(
  ctx: StorageContext,
  id: number
): Promise<Account | undefined> {
  return ctx.data.accounts.find(account => account.id === id);
}

export async function createAccount(
  ctx: StorageContext,
  userId: number,
  account: CreateAccountRequest
): Promise<Account> {
  const now = new Date().toISOString();
  const newAccount: Account = {
    id: ctx.data.nextAccountId++,
    userId,
    name: account.name,
    balance: account.balance,
    createdAt: now,
    updatedAt: now,
  };
  ctx.data.accounts.push(newAccount);
  await ctx.forceSave();
  return newAccount;
}

export async function updateAccount(
  ctx: StorageContext,
  id: number,
  updates: UpdateAccountRequest
): Promise<Account> {
  const index = ctx.data.accounts.findIndex(account => account.id === id);
  if (index === -1) {
    throw new Error(`Account with id ${id} not found`);
  }
  const existing = ctx.data.accounts[index];
  const updated: Account = {
    ...existing,
    ...updates,
    id,
    userId: existing.userId,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
  };
  ctx.data.accounts[index] = updated;
  await ctx.forceSave();
  return updated;
}

export async function deleteAccount(ctx: StorageContext, id: number): Promise<void> {
  const index = ctx.data.accounts.findIndex(account => account.id === id);
  if (index === -1) {
    throw new Error(`Account with id ${id} not found`);
  }
  // Cascade: remove all transactions for this account
  ctx.data.transactions = ctx.data.transactions.filter(trans => trans.accountId !== id);
  ctx.data.accounts.splice(index, 1);
  await ctx.forceSave();
}

// ==================== Categories ====================

export async function getCategory(
  ctx: StorageContext,
  id: number
): Promise<Category | undefined> {
  return ctx.data.categories.find(category => category.id === id);
}

/**
 * Gets categories for a user, auto-initializing defaults if none exist yet.
 *
 * Uses ctx.initializingCategories (a Set on the FileStorage instance) as a
 * per-user lock so that concurrent calls cannot both race to create defaults.
 */
export async function getCategories(
  ctx: StorageContext,
  userId: number
): Promise<Category[]> {
  // First check: return early if categories already exist
  let categories = ctx.data.categories.filter(c => c.userId === userId);
  if (categories.length > 0) return categories;

  // Second check: another call is already initialising – wait for it
  if (ctx.initializingCategories.has(userId)) {
    while (ctx.initializingCategories.has(userId)) {
      await new Promise(resolve => setTimeout(resolve, 10));
      categories = ctx.data.categories.filter(c => c.userId === userId);
      if (categories.length > 0) return categories;
    }
    categories = ctx.data.categories.filter(c => c.userId === userId);
    if (categories.length > 0) return categories;
  }

  // Claim the initialisation lock (JS is single-threaded: check + add is atomic)
  if (!ctx.initializingCategories.has(userId)) {
    // Double-check before claiming
    categories = ctx.data.categories.filter(c => c.userId === userId);
    if (categories.length > 0) return categories;

    ctx.initializingCategories.add(userId);

    try {
      // Triple-check after acquiring lock
      categories = ctx.data.categories.filter(c => c.userId === userId);
      if (categories.length > 0) return categories;

      const prefs = await getUserPreferences(ctx, userId);
      const language = (prefs?.language || "en") as "en" | "de" | "es";

      initializeDefaultCategories(ctx, userId, language);
      await ctx.forceSave();

      return ctx.data.categories.filter(c => c.userId === userId);
    } finally {
      ctx.initializingCategories.delete(userId);
    }
  } else {
    // Edge case: another call started while we waited
    while (ctx.initializingCategories.has(userId)) {
      await new Promise(resolve => setTimeout(resolve, 10));
      categories = ctx.data.categories.filter(c => c.userId === userId);
      if (categories.length > 0) return categories;
    }
  }

  return ctx.data.categories.filter(c => c.userId === userId);
}

export async function createCategory(
  ctx: StorageContext,
  userId: number,
  category: CreateCategoryRequest
): Promise<Category> {
  const now = new Date().toISOString();
  const newCategory: Category = {
    id: ctx.data.nextCategoryId++,
    userId,
    name: category.name,
    type: category.type || "expense",
    createdAt: now,
  };
  ctx.data.categories.push(newCategory);
  await ctx.forceSave();
  return newCategory;
}

export async function deleteCategory(ctx: StorageContext, id: number): Promise<void> {
  const index = ctx.data.categories.findIndex(category => category.id === id);
  if (index === -1) {
    throw new Error(`Category with id ${id} not found`);
  }

  // Cascade: remove sub-categories and clear category refs from transactions
  ctx.data.subCategories = ctx.data.subCategories.filter(sub => sub.categoryId !== id);
  ctx.data.transactions.forEach(trans => {
    if (trans.categoryId === id) {
      trans.categoryId = null;
      trans.subCategoryId = null;
    }
  });
  ctx.data.categories.splice(index, 1);
  await ctx.forceSave();
}

// ==================== Sub-Categories ====================

export async function getSubCategories(
  ctx: StorageContext,
  userId: number,
  categoryId?: number
): Promise<SubCategory[]> {
  let subCategories = ctx.data.subCategories.filter(sub => sub.userId === userId);
  if (categoryId !== undefined) {
    subCategories = subCategories.filter(sub => sub.categoryId === categoryId);
  }
  return subCategories;
}

export async function createSubCategory(
  ctx: StorageContext,
  userId: number,
  subCategory: CreateSubCategoryRequest
): Promise<SubCategory> {
  const now = new Date().toISOString();
  const newSubCategory: SubCategory = {
    id: ctx.data.nextSubCategoryId++,
    userId,
    categoryId: subCategory.categoryId,
    name: subCategory.name,
    createdAt: now,
  };
  ctx.data.subCategories.push(newSubCategory);
  await ctx.forceSave();
  return newSubCategory;
}

export async function deleteSubCategory(ctx: StorageContext, id: number): Promise<void> {
  const index = ctx.data.subCategories.findIndex(sub => sub.id === id);
  if (index === -1) {
    throw new Error(`SubCategory with id ${id} not found`);
  }
  // Clear sub-category references from transactions
  ctx.data.transactions.forEach(trans => {
    if (trans.subCategoryId === id) {
      trans.subCategoryId = null;
    }
  });
  ctx.data.subCategories.splice(index, 1);
  await ctx.forceSave();
}

// ==================== Transactions ====================

export async function getTransactions(
  ctx: StorageContext,
  userId: number,
  filters?: { accountId?: number; categoryId?: number; startDate?: string; endDate?: string }
): Promise<Transaction[]> {
  let transactions = ctx.data.transactions.filter(trans => trans.userId === userId);

  // Backward compatibility: ensure tags field exists
  transactions = transactions.map(trans => ({ ...trans, tags: trans.tags || [] }));

  if (filters?.accountId) {
    transactions = transactions.filter(trans => trans.accountId === filters.accountId);
  }
  if (filters?.categoryId) {
    transactions = transactions.filter(trans => trans.categoryId === filters.categoryId);
  }
  if (filters?.startDate) {
    transactions = transactions.filter(trans => trans.date >= filters.startDate!);
  }
  if (filters?.endDate) {
    transactions = transactions.filter(trans => trans.date <= filters.endDate!);
  }

  transactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  return transactions;
}

export async function getTransaction(
  ctx: StorageContext,
  id: number
): Promise<Transaction | undefined> {
  const transaction = ctx.data.transactions.find(trans => trans.id === id);
  return transaction ? { ...transaction, tags: transaction.tags || [] } : undefined;
}

export async function createTransaction(
  ctx: StorageContext,
  userId: number,
  transaction: CreateTransactionRequest
): Promise<Transaction> {
  const now = new Date().toISOString();

  const account = await getAccount(ctx, transaction.accountId);
  if (!account) {
    throw new Error(`Account with id ${transaction.accountId} not found`);
  }
  if (account.userId !== userId) {
    throw new Error("Account does not belong to user");
  }

  if (transaction.categoryId !== null && transaction.categoryId !== undefined) {
    const categories = await getCategories(ctx, userId);
    const category = categories.find(c => c.id === transaction.categoryId);
    if (!category) {
      throw new Error("Category not found or does not belong to user");
    }
  }

  let finalCategoryId = transaction.categoryId ?? null;

  if (transaction.subCategoryId !== null && transaction.subCategoryId !== undefined) {
    const subCategories = await getSubCategories(ctx, userId);
    const subCategory = subCategories.find(s => s.id === transaction.subCategoryId);
    if (!subCategory) {
      throw new Error("Sub-category not found or does not belong to user");
    }
    if (finalCategoryId !== null && finalCategoryId !== undefined) {
      if (subCategory.categoryId !== finalCategoryId) {
        throw new Error("Sub-category does not belong to the specified category");
      }
    } else {
      finalCategoryId = subCategory.categoryId;
    }
  }

  const newTransaction: Transaction = {
    id: ctx.data.nextTransactionId++,
    userId,
    accountId: transaction.accountId,
    amount: transaction.amount,
    description: transaction.description,
    categoryId: finalCategoryId,
    subCategoryId: transaction.subCategoryId ?? null,
    tags: transaction.tags ?? [],
    date: transaction.date,
    createdAt: now,
    updatedAt: now,
  };

  ctx.data.transactions.push(newTransaction);

  // Update account balance
  account.balance += transaction.amount;
  account.updatedAt = now;

  await ctx.forceSave();
  return newTransaction;
}

export async function updateTransaction(
  ctx: StorageContext,
  id: number,
  updates: UpdateTransactionRequest
): Promise<Transaction> {
  const index = ctx.data.transactions.findIndex(trans => trans.id === id);
  if (index === -1) {
    throw new Error(`Transaction with id ${id} not found`);
  }

  const existing = ctx.data.transactions[index];
  const oldAmount = existing.amount;
  const oldAccountId = existing.accountId;

  if (updates.amount !== undefined || updates.accountId !== undefined) {
    const oldAccount = await getAccount(ctx, oldAccountId);
    if (oldAccount) {
      oldAccount.balance -= oldAmount;
      oldAccount.updatedAt = new Date().toISOString();
    }

    const newAccountId = updates.accountId ?? oldAccountId;
    const newAmount = updates.amount ?? oldAmount;
    const newAccount = await getAccount(ctx, newAccountId);
    if (!newAccount) {
      throw new Error(`Account with id ${newAccountId} not found`);
    }
    if (newAccount.userId !== existing.userId) {
      throw new Error("Account does not belong to user");
    }
    newAccount.balance += newAmount;
    newAccount.updatedAt = new Date().toISOString();
  }

  const computedUpdates: Partial<UpdateTransactionRequest> = {};

  if (updates.categoryId !== undefined) {
    if (updates.categoryId !== null) {
      const categories = await getCategories(ctx, existing.userId);
      const category = categories.find(c => c.id === updates.categoryId);
      if (!category) {
        throw new Error("Category not found or does not belong to user");
      }
    }
    if (updates.categoryId === null) {
      computedUpdates.subCategoryId = null;
    } else {
      if (updates.subCategoryId === undefined && existing.subCategoryId !== null) {
        const subCategories = await getSubCategories(ctx, existing.userId);
        const existingSubCategory = subCategories.find(s => s.id === existing.subCategoryId);
        if (existingSubCategory && existingSubCategory.categoryId !== updates.categoryId) {
          computedUpdates.subCategoryId = null;
        }
      }
    }
  }

  if (updates.subCategoryId !== undefined && updates.subCategoryId !== null) {
    const subCategories = await getSubCategories(ctx, existing.userId);
    const subCategory = subCategories.find(s => s.id === updates.subCategoryId);
    if (!subCategory) {
      throw new Error("Sub-category not found or does not belong to user");
    }
    const categoryId = updates.categoryId ?? existing.categoryId;
    if (categoryId !== null && categoryId !== undefined) {
      if (subCategory.categoryId !== categoryId) {
        throw new Error("Sub-category does not belong to the specified category");
      }
    } else {
      computedUpdates.categoryId = subCategory.categoryId;
    }
  }

  const updated: Transaction = {
    ...existing,
    ...updates,
    ...computedUpdates,
    id,
    userId: existing.userId,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
  };

  ctx.data.transactions[index] = updated;
  await ctx.forceSave();
  return updated;
}

export async function deleteTransaction(ctx: StorageContext, id: number): Promise<void> {
  const index = ctx.data.transactions.findIndex(trans => trans.id === id);
  if (index === -1) {
    throw new Error(`Transaction with id ${id} not found`);
  }

  const transaction = ctx.data.transactions[index];
  const account = await getAccount(ctx, transaction.accountId);
  if (account) {
    account.balance -= transaction.amount;
    account.updatedAt = new Date().toISOString();
  }

  ctx.data.transactions.splice(index, 1);
  await ctx.forceSave();
}

// ==================== Recurring Transactions ====================

export async function getRecurringTransactions(
  ctx: StorageContext,
  userId: number
): Promise<RecurringTransaction[]> {
  return ctx.data.recurringTransactions.filter(rt => rt.userId === userId);
}

export async function getRecurringTransaction(
  ctx: StorageContext,
  id: number
): Promise<RecurringTransaction | undefined> {
  return ctx.data.recurringTransactions.find(rt => rt.id === id);
}

export async function createRecurringTransaction(
  ctx: StorageContext,
  userId: number,
  recurringTransaction: CreateRecurringTransactionRequest
): Promise<RecurringTransaction> {
  const now = new Date().toISOString();

  const account = await getAccount(ctx, recurringTransaction.accountId);
  if (!account) {
    throw new Error(`Account with id ${recurringTransaction.accountId} not found`);
  }
  if (account.userId !== userId) {
    throw new Error("Account does not belong to user");
  }

  if (recurringTransaction.categoryId !== null && recurringTransaction.categoryId !== undefined) {
    const categories = await getCategories(ctx, userId);
    const category = categories.find(c => c.id === recurringTransaction.categoryId);
    if (!category) {
      throw new Error("Category not found or does not belong to user");
    }
  }

  let finalCategoryId = recurringTransaction.categoryId ?? null;
  if (recurringTransaction.subCategoryId !== null && recurringTransaction.subCategoryId !== undefined) {
    const subCategories = await getSubCategories(ctx, userId);
    const subCategory = subCategories.find(s => s.id === recurringTransaction.subCategoryId);
    if (!subCategory) {
      throw new Error("Sub-category not found or does not belong to user");
    }
    if (finalCategoryId !== null && finalCategoryId !== undefined) {
      if (subCategory.categoryId !== finalCategoryId) {
        throw new Error("Sub-category does not belong to the specified category");
      }
    } else {
      finalCategoryId = subCategory.categoryId;
    }
  }

  const newRecurringTransaction: RecurringTransaction = {
    id: ctx.data.nextRecurringTransactionId++,
    userId,
    accountId: recurringTransaction.accountId,
    amount: recurringTransaction.amount,
    description: recurringTransaction.description,
    categoryId: finalCategoryId,
    subCategoryId: recurringTransaction.subCategoryId ?? null,
    frequency: recurringTransaction.frequency,
    startDate: recurringTransaction.startDate,
    endDate: recurringTransaction.endDate ?? null,
    nextDueDate: recurringTransaction.nextDueDate,
    isActive: recurringTransaction.isActive !== undefined ? recurringTransaction.isActive : true,
    createdAt: now,
    updatedAt: now,
  };

  ctx.data.recurringTransactions.push(newRecurringTransaction);
  await ctx.forceSave();
  return newRecurringTransaction;
}

export async function updateRecurringTransaction(
  ctx: StorageContext,
  id: number,
  updates: UpdateRecurringTransactionRequest
): Promise<RecurringTransaction> {
  const index = ctx.data.recurringTransactions.findIndex(rt => rt.id === id);
  if (index === -1) {
    throw new Error(`Recurring transaction with id ${id} not found`);
  }

  const existing = ctx.data.recurringTransactions[index];

  if (updates.accountId !== undefined) {
    const account = await getAccount(ctx, updates.accountId);
    if (!account) {
      throw new Error(`Account with id ${updates.accountId} not found`);
    }
    if (account.userId !== existing.userId) {
      throw new Error("Account does not belong to user");
    }
  }

  if (updates.categoryId !== undefined && updates.categoryId !== null) {
    const categories = await getCategories(ctx, existing.userId);
    const category = categories.find(c => c.id === updates.categoryId);
    if (!category) {
      throw new Error("Category not found or does not belong to user");
    }
  }

  let finalCategoryId = updates.categoryId ?? existing.categoryId;
  if (updates.subCategoryId !== undefined && updates.subCategoryId !== null) {
    const subCategories = await getSubCategories(ctx, existing.userId);
    const subCategory = subCategories.find(s => s.id === updates.subCategoryId);
    if (!subCategory) {
      throw new Error("Sub-category not found or does not belong to user");
    }
    if (finalCategoryId !== null && finalCategoryId !== undefined) {
      if (subCategory.categoryId !== finalCategoryId) {
        throw new Error("Sub-category does not belong to the specified category");
      }
    } else {
      finalCategoryId = subCategory.categoryId;
    }
  }

  const updated: RecurringTransaction = {
    ...existing,
    ...updates,
    categoryId: finalCategoryId,
    id,
    userId: existing.userId,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
  };

  ctx.data.recurringTransactions[index] = updated;
  await ctx.forceSave();
  return updated;
}

export async function deleteRecurringTransaction(
  ctx: StorageContext,
  id: number
): Promise<void> {
  const index = ctx.data.recurringTransactions.findIndex(rt => rt.id === id);
  if (index === -1) {
    throw new Error(`Recurring transaction with id ${id} not found`);
  }
  ctx.data.recurringTransactions.splice(index, 1);
  await ctx.forceSave();
}

export async function generateTransactionsFromRecurring(
  ctx: StorageContext,
  userId: number
): Promise<Transaction[]> {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const today = now.toISOString().split("T")[0];

  const activeRecurring = ctx.data.recurringTransactions.filter(
    rt =>
      rt.userId === userId &&
      rt.isActive &&
      rt.nextDueDate <= today &&
      (rt.endDate === null || rt.endDate >= today)
  );

  const generatedTransactions: Transaction[] = [];

  for (const recurring of activeRecurring) {
    const nextDue = new Date(recurring.nextDueDate);
    nextDue.setHours(0, 0, 0, 0);
    const nextDueStr = nextDue.toISOString().split("T")[0];

    if (nextDueStr <= today) {
      const transaction = await createTransaction(ctx, userId, {
        accountId: recurring.accountId,
        amount: recurring.amount,
        description: recurring.description,
        categoryId: recurring.categoryId,
        subCategoryId: recurring.subCategoryId,
        tags: [],
        date: nextDueStr,
      });

      generatedTransactions.push(transaction);

      const nextDueDate = new Date(nextDue);
      let newNextDueDate: Date;

      switch (recurring.frequency) {
        case "daily":
          newNextDueDate = new Date(nextDueDate);
          newNextDueDate.setDate(nextDueDate.getDate() + 1);
          break;
        case "weekly":
          newNextDueDate = new Date(nextDueDate);
          newNextDueDate.setDate(nextDueDate.getDate() + 7);
          break;
        case "monthly":
          newNextDueDate = new Date(nextDueDate);
          newNextDueDate.setMonth(nextDueDate.getMonth() + 1);
          break;
        case "yearly":
          newNextDueDate = new Date(nextDueDate);
          newNextDueDate.setFullYear(nextDueDate.getFullYear() + 1);
          break;
      }

      const endDate = recurring.endDate ? new Date(recurring.endDate) : null;
      if (!endDate || newNextDueDate <= endDate) {
        await updateRecurringTransaction(ctx, recurring.id, {
          nextDueDate: newNextDueDate.toISOString().split("T")[0],
        });
      } else {
        await updateRecurringTransaction(ctx, recurring.id, { isActive: false });
      }
    }
  }

  return generatedTransactions;
}

// ==================== Bulk Import ====================

export interface BulkImportResult {
  accounts: number;
  categories: number;
  subCategories: number;
  transactions: number;
  recurringTransactions: number;
}

/**
 * Imports budget data for a user in a single atomic pass.
 *
 * All in-memory mutations happen before the single forceSave() call,
 * replacing the O(n) per-row saves of the previous per-operation approach.
 *
 * If merge=false: clears all existing categories, subCategories,
 * transactions, and recurringTransactions first (reversing account balances
 * so they reflect a clean state). Accounts themselves are never deleted —
 * they are matched by name and updated or created.
 */
export async function bulkImportBudgetData(
  ctx: StorageContext,
  userId: number,
  opts: {
    accounts: any[];
    categories: any[];
    subCategories: any[];
    transactions: any[];
    recurringTransactions: any[];
    merge: boolean;
  }
): Promise<BulkImportResult> {
  const {
    accounts = [],
    categories = [],
    subCategories = [],
    transactions = [],
    recurringTransactions = [],
    merge,
  } = opts;

  const now = new Date().toISOString();

  // --- Clear phase (merge=false only) ---
  if (!merge) {
    // Reverse all transaction effects on account balances before wiping
    for (const trans of ctx.data.transactions.filter(t => t.userId === userId)) {
      const account = ctx.data.accounts.find(a => a.id === trans.accountId);
      if (account) {
        account.balance -= trans.amount;
        account.updatedAt = now;
      }
    }
    ctx.data.categories = ctx.data.categories.filter(c => c.userId !== userId);
    ctx.data.subCategories = ctx.data.subCategories.filter(s => s.userId !== userId);
    ctx.data.transactions = ctx.data.transactions.filter(t => t.userId !== userId);
    ctx.data.recurringTransactions = ctx.data.recurringTransactions.filter(rt => rt.userId !== userId);
  }

  const counts: BulkImportResult = { accounts: 0, categories: 0, subCategories: 0, transactions: 0, recurringTransactions: 0 };

  // --- Accounts ---
  for (const account of accounts) {
    const found = ctx.data.accounts.find(a => a.userId === userId && a.name === account.name);
    if (found && merge) {
      found.balance = account.balance ?? found.balance;
      found.updatedAt = now;
      counts.accounts++;
    } else if (!found) {
      ctx.data.accounts.push({
        id: ctx.data.nextAccountId++,
        userId,
        name: account.name,
        balance: account.balance ?? 0,
        createdAt: now,
        updatedAt: now,
      });
      counts.accounts++;
    }
  }

  // --- Categories (build old-id → new-id map) ---
  const categoryMap = new Map<string, number>(); // name → new id
  for (const category of categories) {
    const found = ctx.data.categories.find(c => c.userId === userId && c.name === category.name);
    if (!found) {
      const newId = ctx.data.nextCategoryId++;
      ctx.data.categories.push({
        id: newId,
        userId,
        name: category.name,
        type: category.type || "expense",
        createdAt: now,
      });
      categoryMap.set(category.name, newId);
      counts.categories++;
    } else if (merge) {
      categoryMap.set(category.name, found.id);
    }
  }

  // --- SubCategories (build old-id → new-id map) ---
  const subCategoryMap = new Map<string, number>(); // "catName:subName" → new id
  for (const sub of subCategories) {
    const categoryName = categories.find((c: any) => c.id === sub.categoryId)?.name;
    if (!categoryName) continue;
    const newCategoryId = categoryMap.get(categoryName);
    if (!newCategoryId) continue;
    const found = ctx.data.subCategories.find(
      s => s.userId === userId && s.name === sub.name && s.categoryId === newCategoryId
    );
    if (!found) {
      const newId = ctx.data.nextSubCategoryId++;
      ctx.data.subCategories.push({
        id: newId,
        userId,
        categoryId: newCategoryId,
        name: sub.name,
        createdAt: now,
      });
      subCategoryMap.set(`${categoryName}:${sub.name}`, newId);
      counts.subCategories++;
    } else if (merge) {
      subCategoryMap.set(`${categoryName}:${sub.name}`, found.id);
    }
  }

  // --- Transactions ---
  const userAccounts = ctx.data.accounts.filter(a => a.userId === userId);
  for (const trans of transactions) {
    const accountName = accounts.find((a: any) => a.id === trans.accountId)?.name;
    const account = userAccounts.find(a => a.name === accountName);
    if (!account) continue;

    let categoryId: number | null = null;
    let subCategoryId: number | null = null;
    if (trans.categoryId) {
      const catName = categories.find((c: any) => c.id === trans.categoryId)?.name;
      if (catName) categoryId = categoryMap.get(catName) ?? null;
    }
    if (trans.subCategoryId && categoryId) {
      const subName = subCategories.find((s: any) => s.id === trans.subCategoryId)?.name;
      const catName = categories.find((c: any) => c.id === trans.categoryId)?.name;
      if (subName && catName) subCategoryId = subCategoryMap.get(`${catName}:${subName}`) ?? null;
    }

    ctx.data.transactions.push({
      id: ctx.data.nextTransactionId++,
      userId,
      accountId: account.id,
      amount: trans.amount,
      description: trans.description ?? "",
      categoryId,
      subCategoryId,
      tags: trans.tags || [],
      date: trans.date,
      createdAt: now,
      updatedAt: now,
    });
    account.balance += trans.amount;
    account.updatedAt = now;
    counts.transactions++;
  }

  // --- Recurring Transactions ---
  for (const rt of recurringTransactions) {
    const accountName = accounts.find((a: any) => a.id === rt.accountId)?.name;
    const account = userAccounts.find(a => a.name === accountName);
    if (!account) continue;

    let categoryId: number | null = null;
    let subCategoryId: number | null = null;
    if (rt.categoryId) {
      const catName = categories.find((c: any) => c.id === rt.categoryId)?.name;
      if (catName) categoryId = categoryMap.get(catName) ?? null;
    }
    if (rt.subCategoryId && categoryId) {
      const subName = subCategories.find((s: any) => s.id === rt.subCategoryId)?.name;
      const catName = categories.find((c: any) => c.id === rt.categoryId)?.name;
      if (subName && catName) subCategoryId = subCategoryMap.get(`${catName}:${subName}`) ?? null;
    }

    ctx.data.recurringTransactions.push({
      id: ctx.data.nextRecurringTransactionId++,
      userId,
      accountId: account.id,
      amount: rt.amount,
      description: rt.description ?? "",
      categoryId,
      subCategoryId,
      frequency: rt.frequency,
      startDate: rt.startDate,
      endDate: rt.endDate ?? null,
      nextDueDate: rt.nextDueDate,
      isActive: rt.isActive !== undefined ? rt.isActive : true,
      createdAt: now,
      updatedAt: now,
    });
    counts.recurringTransactions++;
  }

  await ctx.forceSave();
  return counts;
}
