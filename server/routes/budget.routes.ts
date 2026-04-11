import type { Express } from "express";
import { api } from "@shared/routes";
import { storage } from "../storage";
import { requireAuth, createAuditLog, asyncHandler, validateIdParam, requireToolPermission } from "./helpers";


export function registerBudgetRoutes(app: Express): void {
// ==================== Finance Routes ====================
// Accounts
app.get('/api/finance/accounts', requireAuth, requireToolPermission("tool:budget"), asyncHandler('GET_ACCOUNTS', async (req, res) => {
  const userId = req.session.userId!;
  const accounts = await storage.getAccounts(userId);
  res.json(accounts);
}));

app.post('/api/finance/accounts', requireAuth, requireToolPermission("tool:budget"), asyncHandler('CREATE_ACCOUNT', async (req, res) => {
  const userId = req.session.userId!;
  const input = api.finance.accounts.create.input.parse(req.body);
  const account = await storage.createAccount(userId, input);
  await createAuditLog(userId, 'create', 'account', account.id, { name: account.name, balance: account.balance }, req);
  res.status(201).json(account);
}));

app.put('/api/finance/accounts/:id', requireAuth, requireToolPermission("tool:budget"), asyncHandler('UPDATE_ACCOUNT', async (req, res) => {
  const userId = req.session.userId!;
  const accountId = validateIdParam(req, res, 'id');
  if (accountId === null) return;
  const account = await storage.getAccount(accountId);
  if (!account) {
    return res.status(404).json({ message: 'Account not found' });
  }
  if (account.userId !== userId) {
    return res.status(403).json({ message: 'Access denied' });
  }
  const input = api.finance.accounts.update.input.parse(req.body);
  const updated = await storage.updateAccount(accountId, input);
  await createAuditLog(userId, 'update', 'account', accountId, input, req);
  res.json(updated);
}));

app.delete('/api/finance/accounts/:id', requireAuth, requireToolPermission("tool:budget"), asyncHandler('DELETE_ACCOUNT', async (req, res) => {
  const userId = req.session.userId!;
  const accountId = validateIdParam(req, res, 'id');
  if (accountId === null) return;
  const account = await storage.getAccount(accountId);
  if (!account) {
    return res.status(404).json({ message: 'Account not found' });
  }
  if (account.userId !== userId) {
    return res.status(403).json({ message: 'Access denied' });
  }
  await storage.deleteAccount(accountId);
  await createAuditLog(userId, 'delete', 'account', accountId, { name: account.name }, req);
  res.status(204).send();
}));

// Categories
app.get('/api/finance/categories', requireAuth, requireToolPermission("tool:budget"), asyncHandler('GET_CATEGORIES', async (req, res) => {
  const userId = req.session.userId!;
  const categories = await storage.getCategories(userId);
  res.json(categories);
}));

app.post('/api/finance/categories', requireAuth, requireToolPermission("tool:budget"), asyncHandler('CREATE_CATEGORY', async (req, res) => {
  const userId = req.session.userId!;
  const input = api.finance.categories.create.input.parse(req.body);
  const category = await storage.createCategory(userId, input);
  await createAuditLog(userId, 'create', 'category', category.id, { name: category.name }, req);
  res.status(201).json(category);
}));

app.delete('/api/finance/categories/:id', requireAuth, requireToolPermission("tool:budget"), asyncHandler('DELETE_CATEGORY', async (req, res) => {
  const userId = req.session.userId!;
  const categoryId = validateIdParam(req, res, 'id');
  if (categoryId === null) return;
  // Use getCategory directly to avoid side effects from getCategories (which initializes defaults)
  const category = await storage.getCategory(categoryId);
  if (!category || category.userId !== userId) {
    return res.status(404).json({ message: 'Category not found' });
  }
  await storage.deleteCategory(categoryId);
  await createAuditLog(userId, 'delete', 'category', categoryId, { name: category.name }, req);
  res.status(204).send();
}));

// SubCategories
app.get('/api/finance/sub-categories', requireAuth, requireToolPermission("tool:budget"), asyncHandler('GET_SUB_CATEGORIES', async (req, res) => {
  const userId = req.session.userId!;
  const categoryId = req.query.categoryId ? Number(req.query.categoryId) : undefined;
  const subCategories = await storage.getSubCategories(userId, categoryId);
  res.json(subCategories);
}));

app.post('/api/finance/sub-categories', requireAuth, requireToolPermission("tool:budget"), asyncHandler('CREATE_SUB_CATEGORY', async (req, res) => {
  const userId = req.session.userId!;
  const input = api.finance.subCategories.create.input.parse(req.body);
  const categories = await storage.getCategories(userId);
  const category = categories.find(c => c.id === input.categoryId);
  if (!category) {
    return res.status(404).json({ message: 'Category not found' });
  }
  const subCategory = await storage.createSubCategory(userId, input);
  await createAuditLog(userId, 'create', 'sub_category', subCategory.id, { name: subCategory.name, categoryId: input.categoryId }, req);
  res.status(201).json(subCategory);
}));

app.delete('/api/finance/sub-categories/:id', requireAuth, requireToolPermission("tool:budget"), asyncHandler('DELETE_SUB_CATEGORY', async (req, res) => {
  const userId = req.session.userId!;
  const subCategoryId = validateIdParam(req, res, 'id');
  if (subCategoryId === null) return;
  const subCategories = await storage.getSubCategories(userId);
  const subCategory = subCategories.find(s => s.id === subCategoryId);
  if (!subCategory) {
    return res.status(404).json({ message: 'SubCategory not found' });
  }
  await storage.deleteSubCategory(subCategoryId);
  await createAuditLog(userId, 'delete', 'sub_category', subCategoryId, { name: subCategory.name }, req);
  res.status(204).send();
}));

// Transactions
app.get('/api/finance/transactions', requireAuth, requireToolPermission("tool:budget"), asyncHandler('GET_TRANSACTIONS', async (req, res) => {
  const userId = req.session.userId!;
  const filters = {
    accountId: req.query.accountId ? Number(req.query.accountId) : undefined,
    categoryId: req.query.categoryId ? Number(req.query.categoryId) : undefined,
    startDate: req.query.startDate as string | undefined,
    endDate: req.query.endDate as string | undefined,
  };
  const transactions = await storage.getTransactions(userId, filters);
  res.json(transactions);
}));

app.post('/api/finance/transactions', requireAuth, requireToolPermission("tool:budget"), asyncHandler('CREATE_TRANSACTION', async (req, res) => {
  const userId = req.session.userId!;
  const input = api.finance.transactions.create.input.parse(req.body);
  const transaction = await storage.createTransaction(userId, input);
  await createAuditLog(userId, 'create', 'transaction', transaction.id, {
    accountId: transaction.accountId,
    amount: transaction.amount,
    description: transaction.description,
  }, req);
  res.status(201).json(transaction);
}));

app.put('/api/finance/transactions/:id', requireAuth, requireToolPermission("tool:budget"), asyncHandler('UPDATE_TRANSACTION', async (req, res) => {
  const userId = req.session.userId!;
  const transactionId = validateIdParam(req, res, 'id');
  if (transactionId === null) return;
  const transaction = await storage.getTransaction(transactionId);
  if (!transaction) {
    return res.status(404).json({ message: 'Transaction not found' });
  }
  if (transaction.userId !== userId) {
    return res.status(403).json({ message: 'Access denied' });
  }
  const input = api.finance.transactions.update.input.parse(req.body);
  if (input.accountId !== undefined) {
    const newAccount = await storage.getAccount(input.accountId);
    if (!newAccount) {
      return res.status(404).json({ message: 'Account not found' });
    }
    if (newAccount.userId !== userId) {
      return res.status(403).json({ message: 'Account does not belong to user' });
    }
  }
  const updated = await storage.updateTransaction(transactionId, input);
  await createAuditLog(userId, 'update', 'transaction', transactionId, input, req);
  res.json(updated);
}));

app.delete('/api/finance/transactions/:id', requireAuth, requireToolPermission("tool:budget"), asyncHandler('DELETE_TRANSACTION', async (req, res) => {
  const userId = req.session.userId!;
  const transactionId = validateIdParam(req, res, 'id');
  if (transactionId === null) return;
  const transaction = await storage.getTransaction(transactionId);
  if (!transaction) {
    return res.status(404).json({ message: 'Transaction not found' });
  }
  if (transaction.userId !== userId) {
    return res.status(403).json({ message: 'Access denied' });
  }
  await storage.deleteTransaction(transactionId);
  await createAuditLog(userId, 'delete', 'transaction', transactionId, {
    description: transaction.description,
    amount: transaction.amount,
  }, req);
  res.status(204).send();
}));

// Recurring Transactions Routes
app.get('/api/finance/recurring-transactions', requireAuth, requireToolPermission("tool:budget"), asyncHandler('GET_RECURRING_TRANSACTIONS', async (req, res) => {
  const userId = req.session.userId!;
  const recurringTransactions = await storage.getRecurringTransactions(userId);
  res.json(recurringTransactions);
}));

app.post('/api/finance/recurring-transactions', requireAuth, requireToolPermission("tool:budget"), asyncHandler('CREATE_RECURRING_TRANSACTION', async (req, res) => {
  const userId = req.session.userId!;
  const input = api.finance.recurringTransactions.create.input.parse(req.body);
  const recurringTransaction = await storage.createRecurringTransaction(userId, input);
  await createAuditLog(userId, 'create', 'recurringTransaction', recurringTransaction.id, {
    accountId: recurringTransaction.accountId,
    amount: recurringTransaction.amount,
    description: recurringTransaction.description,
  }, req);
  res.status(201).json(recurringTransaction);
}));

app.put('/api/finance/recurring-transactions/:id', requireAuth, requireToolPermission("tool:budget"), asyncHandler('UPDATE_RECURRING_TRANSACTION', async (req, res) => {
  const userId = req.session.userId!;
  const recurringTransactionId = validateIdParam(req, res, 'id');
  if (recurringTransactionId === null) return;
  const recurringTransaction = await storage.getRecurringTransaction(recurringTransactionId);
  if (!recurringTransaction) {
    return res.status(404).json({ message: 'Recurring transaction not found' });
  }
  if (recurringTransaction.userId !== userId) {
    return res.status(403).json({ message: 'Access denied' });
  }
  const input = api.finance.recurringTransactions.update.input.parse(req.body);
  if (input.accountId !== undefined) {
    const newAccount = await storage.getAccount(input.accountId);
    if (!newAccount) {
      return res.status(404).json({ message: 'Account not found' });
    }
    if (newAccount.userId !== userId) {
      return res.status(403).json({ message: 'Account does not belong to user' });
    }
  }
  const updated = await storage.updateRecurringTransaction(recurringTransactionId, input);
  await createAuditLog(userId, 'update', 'recurringTransaction', recurringTransactionId, input, req);
  res.json(updated);
}));

app.delete('/api/finance/recurring-transactions/:id', requireAuth, requireToolPermission("tool:budget"), asyncHandler('DELETE_RECURRING_TRANSACTION', async (req, res) => {
  const userId = req.session.userId!;
  const recurringTransactionId = validateIdParam(req, res, 'id');
  if (recurringTransactionId === null) return;
  const recurringTransaction = await storage.getRecurringTransaction(recurringTransactionId);
  if (!recurringTransaction) {
    return res.status(404).json({ message: 'Recurring transaction not found' });
  }
  if (recurringTransaction.userId !== userId) {
    return res.status(403).json({ message: 'Access denied' });
  }
  await storage.deleteRecurringTransaction(recurringTransactionId);
  await createAuditLog(userId, 'delete', 'recurringTransaction', recurringTransactionId, {
    description: recurringTransaction.description,
    amount: recurringTransaction.amount,
  }, req);
  res.status(204).send();
}));

app.post('/api/finance/recurring-transactions/generate', requireAuth, requireToolPermission("tool:budget"), asyncHandler('GENERATE_RECURRING_TRANSACTIONS', async (req, res) => {
  const userId = req.session.userId!;
  const transactions = await storage.generateTransactionsFromRecurring(userId);
  await createAuditLog(userId, 'generate', 'recurringTransaction', undefined, { count: transactions.length }, req);
  res.json({ generated: transactions.length, transactions });
}));

// Import/Export Routes
app.get('/api/finance/export', requireAuth, requireToolPermission("tool:budget"), asyncHandler('EXPORT_BUDGET', async (req, res) => {
  const userId = req.session.userId!;
  const [accounts, categories, subCategories, transactions, recurringTransactions] = await Promise.all([
    storage.getAccounts(userId),
    storage.getCategories(userId),
    storage.getSubCategories(userId),
    storage.getTransactions(userId),
    storage.getRecurringTransactions(userId),
  ]);
  const exportData = {
    accounts: accounts.map(a => ({ ...a, userId: undefined })),
    categories: categories.map(c => ({ ...c, userId: undefined })),
    subCategories: subCategories.map(s => ({ ...s, userId: undefined })),
    transactions: transactions.map(t => ({ ...t, userId: undefined })),
    recurringTransactions: recurringTransactions.map(rt => ({ ...rt, userId: undefined })),
    exportDate: new Date().toISOString(),
  };
  await createAuditLog(userId, 'export', 'budget', undefined, {
    accounts: accounts.length,
    categories: categories.length,
    transactions: transactions.length,
  }, req);
  res.json(exportData);
}));

app.post('/api/finance/import', requireAuth, requireToolPermission("tool:budget"), asyncHandler('IMPORT_BUDGET', async (req, res) => {
  const userId = req.session.userId!;
  const input = api.finance.import.input.parse(req.body);
  const { accounts = [], categories = [], subCategories = [], transactions = [], recurringTransactions = [], merge = false } = input;

  // All mutations (clear + inserts + balance updates) happen in memory,
  // then a single forceSave() at the end. Replaces O(n) per-row saves.
  const imported = await storage.bulkImportBudgetData(userId, {
    accounts, categories, subCategories, transactions, recurringTransactions, merge,
  });

  await createAuditLog(userId, 'import', 'budget', undefined, {
    accounts: imported.accounts, categories: imported.categories, transactions: imported.transactions, merge,
  }, req);
  res.json({ imported });
}));

}
