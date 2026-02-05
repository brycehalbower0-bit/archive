import type { Express } from "express";
import { api } from "@shared/routes";
import { storage } from "../storage";
import { z } from "zod";
import { requireAuth, createAuditLog, asyncHandler, validateIdParam, requireToolPermission, logBackend } from "./helpers";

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

app.post('/api/finance/categories', requireAuth, requireToolPermission("tool:budget"), async (req, res) => {
  const userId = req.session.userId!;
  logBackend('CREATE_CATEGORY', 'start', { userId, body: req.body });
  try {
    const input = api.finance.categories.create.input.parse(req.body);
    const category = await storage.createCategory(userId, input);
    await createAuditLog(userId, 'create', 'category', category.id, { name: category.name }, req);
    logBackend('CREATE_CATEGORY', 'success', { categoryId: category.id });
    res.status(201).json(category);
  } catch (err) {
    if (err instanceof z.ZodError) {
      logBackend('CREATE_CATEGORY', 'error', { validation: err.errors[0].message });
      return res.status(400).json({ message: err.errors[0].message });
    }
    logBackend('CREATE_CATEGORY', 'error', { error: String(err) });
    res.status(500).json({ message: 'Server error' });
  }
});

app.delete('/api/finance/categories/:id', requireAuth, requireToolPermission("tool:budget"), async (req, res) => {
  const userId = req.session.userId!;
  const categoryId = Number(req.params.id);
  logBackend('DELETE_CATEGORY', 'start', { userId, categoryId });
  try {
    // Use getCategory directly to avoid side effects from getCategories (which initializes defaults)
    const category = await storage.getCategory(categoryId);
    if (!category || category.userId !== userId) {
      return res.status(404).json({ message: 'Category not found' });
    }
    await storage.deleteCategory(categoryId);
    await createAuditLog(userId, 'delete', 'category', categoryId, { name: category.name }, req);
    logBackend('DELETE_CATEGORY', 'success', { categoryId });
    res.status(204).send();
  } catch (err) {
    logBackend('DELETE_CATEGORY', 'error', { error: String(err) });
    res.status(500).json({ message: 'Server error' });
  }
});

// SubCategories
app.get('/api/finance/sub-categories', requireAuth, requireToolPermission("tool:budget"), async (req, res) => {
  const userId = req.session.userId!;
  try {
    const categoryId = req.query.categoryId ? Number(req.query.categoryId) : undefined;
    const subCategories = await storage.getSubCategories(userId, categoryId);
    res.json(subCategories);
  } catch (err) {
    logBackend('GET_SUB_CATEGORIES', 'error', { error: String(err) });
    res.status(500).json({ message: 'Server error' });
  }
});

app.post('/api/finance/sub-categories', requireAuth, requireToolPermission("tool:budget"), async (req, res) => {
  const userId = req.session.userId!;
  logBackend('CREATE_SUB_CATEGORY', 'start', { userId, body: req.body });
  try {
    const input = api.finance.subCategories.create.input.parse(req.body);
    const categories = await storage.getCategories(userId);
    const category = categories.find(c => c.id === input.categoryId);
    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }
    const subCategory = await storage.createSubCategory(userId, input);
    await createAuditLog(userId, 'create', 'sub_category', subCategory.id, { name: subCategory.name, categoryId: input.categoryId }, req);
    logBackend('CREATE_SUB_CATEGORY', 'success', { subCategoryId: subCategory.id });
    res.status(201).json(subCategory);
  } catch (err) {
    if (err instanceof z.ZodError) {
      logBackend('CREATE_SUB_CATEGORY', 'error', { validation: err.errors[0].message });
      return res.status(400).json({ message: err.errors[0].message });
    }
    logBackend('CREATE_SUB_CATEGORY', 'error', { error: String(err) });
    res.status(500).json({ message: 'Server error' });
  }
});

app.delete('/api/finance/sub-categories/:id', requireAuth, requireToolPermission("tool:budget"), async (req, res) => {
  const userId = req.session.userId!;
    const subCategoryId = Number(req.params.id);
    logBackend('DELETE_SUB_CATEGORY', 'start', { userId, subCategoryId });
    try {
      const subCategories = await storage.getSubCategories(userId);
      const subCategory = subCategories.find(s => s.id === subCategoryId);
      if (!subCategory) {
        return res.status(404).json({ message: 'SubCategory not found' });
      }
      await storage.deleteSubCategory(subCategoryId);
    await createAuditLog(userId, 'delete', 'sub_category', subCategoryId, { name: subCategory.name }, req);
    logBackend('DELETE_SUB_CATEGORY', 'success', { subCategoryId });
    res.status(204).send();
  } catch (err) {
    logBackend('DELETE_SUB_CATEGORY', 'error', { error: String(err) });
    res.status(500).json({ message: 'Server error' });
  }
});

// Transactions
app.get('/api/finance/transactions', requireAuth, requireToolPermission("tool:budget"), async (req, res) => {
  const userId = req.session.userId!;
  try {
    const filters = {
      accountId: req.query.accountId ? Number(req.query.accountId) : undefined,
      categoryId: req.query.categoryId ? Number(req.query.categoryId) : undefined,
      startDate: req.query.startDate as string | undefined,
      endDate: req.query.endDate as string | undefined,
    };
    const transactions = await storage.getTransactions(userId, filters);
    res.json(transactions);
  } catch (err) {
    logBackend('GET_TRANSACTIONS', 'error', { error: String(err) });
    res.status(500).json({ message: 'Server error' });
  }
});

app.post('/api/finance/transactions', requireAuth, requireToolPermission("tool:budget"), async (req, res) => {
  const userId = req.session.userId!;
  logBackend('CREATE_TRANSACTION', 'start', { userId, body: req.body });
  try {
    const input = api.finance.transactions.create.input.parse(req.body);
    const transaction = await storage.createTransaction(userId, input);
    await createAuditLog(userId, 'create', 'transaction', transaction.id, { 
      accountId: transaction.accountId, 
      amount: transaction.amount, 
      description: transaction.description 
    }, req);
    logBackend('CREATE_TRANSACTION', 'success', { transactionId: transaction.id });
    res.status(201).json(transaction);
  } catch (err) {
    if (err instanceof z.ZodError) {
      logBackend('CREATE_TRANSACTION', 'error', { validation: err.errors[0].message });
      return res.status(400).json({ message: err.errors[0].message });
    }
    logBackend('CREATE_TRANSACTION', 'error', { error: String(err) });
    res.status(500).json({ message: err instanceof Error ? err.message : 'Server error' });
  }
});

app.put('/api/finance/transactions/:id', requireAuth, requireToolPermission("tool:budget"), async (req, res) => {
  const userId = req.session.userId!;
  const transactionId = Number(req.params.id);
  logBackend('UPDATE_TRANSACTION', 'start', { userId, transactionId, body: req.body });
  try {
    const transaction = await storage.getTransaction(transactionId);
    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }
    if (transaction.userId !== userId) {
      return res.status(403).json({ message: 'Access denied' });
    }
    const input = api.finance.transactions.update.input.parse(req.body);
    
    // If account is being changed, verify it belongs to the user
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
    logBackend('UPDATE_TRANSACTION', 'success', { transactionId });
    res.json(updated);
  } catch (err) {
    if (err instanceof z.ZodError) {
      logBackend('UPDATE_TRANSACTION', 'error', { validation: err.errors[0].message });
      return res.status(400).json({ message: err.errors[0].message });
    }
    logBackend('UPDATE_TRANSACTION', 'error', { error: String(err) });
    res.status(500).json({ message: err instanceof Error ? err.message : 'Server error' });
  }
});

app.delete('/api/finance/transactions/:id', requireAuth, requireToolPermission("tool:budget"), async (req, res) => {
  const userId = req.session.userId!;
  const transactionId = Number(req.params.id);
  logBackend('DELETE_TRANSACTION', 'start', { userId, transactionId });
  try {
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
      amount: transaction.amount 
    }, req);
    logBackend('DELETE_TRANSACTION', 'success', { transactionId });
    res.status(204).send();
  } catch (err) {
    logBackend('DELETE_TRANSACTION', 'error', { error: String(err) });
    res.status(500).json({ message: 'Server error' });
  }
});

// Recurring Transactions Routes
app.get('/api/finance/recurring-transactions', requireAuth, requireToolPermission("tool:budget"), async (req, res) => {
  const userId = req.session.userId!;
  try {
    const recurringTransactions = await storage.getRecurringTransactions(userId);
    res.json(recurringTransactions);
  } catch (err) {
    logBackend('GET_RECURRING_TRANSACTIONS', 'error', { error: String(err) });
    res.status(500).json({ message: 'Server error' });
  }
});

app.post('/api/finance/recurring-transactions', requireAuth, requireToolPermission("tool:budget"), async (req, res) => {
  const userId = req.session.userId!;
  logBackend('CREATE_RECURRING_TRANSACTION', 'start', { userId, body: req.body });
  try {
    const input = api.finance.recurringTransactions.create.input.parse(req.body);
    const recurringTransaction = await storage.createRecurringTransaction(userId, input);
    await createAuditLog(userId, 'create', 'recurringTransaction', recurringTransaction.id, { 
      accountId: recurringTransaction.accountId, 
      amount: recurringTransaction.amount, 
      description: recurringTransaction.description 
    }, req);
    logBackend('CREATE_RECURRING_TRANSACTION', 'success', { recurringTransactionId: recurringTransaction.id });
    res.status(201).json(recurringTransaction);
  } catch (err) {
    if (err instanceof z.ZodError) {
      logBackend('CREATE_RECURRING_TRANSACTION', 'error', { validation: err.errors[0].message });
      return res.status(400).json({ message: err.errors[0].message });
    }
    logBackend('CREATE_RECURRING_TRANSACTION', 'error', { error: String(err) });
    res.status(500).json({ message: err instanceof Error ? err.message : 'Server error' });
  }
});

app.put('/api/finance/recurring-transactions/:id', requireAuth, requireToolPermission("tool:budget"), async (req, res) => {
  const userId = req.session.userId!;
  const recurringTransactionId = Number(req.params.id);
  logBackend('UPDATE_RECURRING_TRANSACTION', 'start', { userId, recurringTransactionId, body: req.body });
  try {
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
    logBackend('UPDATE_RECURRING_TRANSACTION', 'success', { recurringTransactionId });
    res.json(updated);
  } catch (err) {
    if (err instanceof z.ZodError) {
      logBackend('UPDATE_RECURRING_TRANSACTION', 'error', { validation: err.errors[0].message });
      return res.status(400).json({ message: err.errors[0].message });
    }
    logBackend('UPDATE_RECURRING_TRANSACTION', 'error', { error: String(err) });
    res.status(500).json({ message: err instanceof Error ? err.message : 'Server error' });
  }
});

app.delete('/api/finance/recurring-transactions/:id', requireAuth, requireToolPermission("tool:budget"), async (req, res) => {
  const userId = req.session.userId!;
  const recurringTransactionId = Number(req.params.id);
  logBackend('DELETE_RECURRING_TRANSACTION', 'start', { userId, recurringTransactionId });
  try {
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
      amount: recurringTransaction.amount 
    }, req);
    logBackend('DELETE_RECURRING_TRANSACTION', 'success', { recurringTransactionId });
    res.status(204).send();
  } catch (err) {
    logBackend('DELETE_RECURRING_TRANSACTION', 'error', { error: String(err) });
    res.status(500).json({ message: 'Server error' });
  }
});

app.post('/api/finance/recurring-transactions/generate', requireAuth, requireToolPermission("tool:budget"), async (req, res) => {
  const userId = req.session.userId!;
  logBackend('GENERATE_RECURRING_TRANSACTIONS', 'start', { userId });
  try {
    const transactions = await storage.generateTransactionsFromRecurring(userId);
    await createAuditLog(userId, 'generate', 'recurringTransaction', undefined, { 
      count: transactions.length 
    }, req);
    logBackend('GENERATE_RECURRING_TRANSACTIONS', 'success', { count: transactions.length });
    res.json({ generated: transactions.length, transactions });
  } catch (err) {
    logBackend('GENERATE_RECURRING_TRANSACTIONS', 'error', { error: String(err) });
    res.status(500).json({ message: 'Server error' });
  }
});

// Import/Export Routes
app.get('/api/finance/export', requireAuth, requireToolPermission("tool:budget"), async (req, res) => {
  const userId = req.session.userId!;
  logBackend('EXPORT_BUDGET', 'start', { userId });
  try {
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
    logBackend('EXPORT_BUDGET', 'success', { exportDate: exportData.exportDate });
    res.json(exportData);
  } catch (err) {
    logBackend('EXPORT_BUDGET', 'error', { error: String(err) });
    res.status(500).json({ message: 'Server error' });
  }
});

app.post('/api/finance/import', requireAuth, requireToolPermission("tool:budget"), async (req, res) => {
  const userId = req.session.userId!;
  logBackend('IMPORT_BUDGET', 'start', { userId });
  try {
    const input = api.finance.import.input.parse(req.body);
    const { accounts = [], categories = [], subCategories = [], transactions = [], recurringTransactions = [], merge = false } = input;

    if (!merge) {
      // Delete existing data before import (except accounts - we'll update balances)
      const existingCategories = await storage.getCategories(userId);
      const existingSubCategories = await storage.getSubCategories(userId);
      const existingTransactions = await storage.getTransactions(userId);
      const existingRecurringTransactions = await storage.getRecurringTransactions(userId);

      for (const cat of existingCategories) {
        await storage.deleteCategory(cat.id);
      }
      for (const sub of existingSubCategories) {
        await storage.deleteSubCategory(sub.id);
      }
      for (const trans of existingTransactions) {
        await storage.deleteTransaction(trans.id);
      }
      for (const rec of existingRecurringTransactions) {
        await storage.deleteRecurringTransaction(rec.id);
      }
    }

    let importedAccounts = 0;
    let importedCategories = 0;
    let importedSubCategories = 0;
    let importedTransactions = 0;
    let importedRecurringTransactions = 0;

    // Import accounts (merge mode: update existing, create new)
    for (const account of accounts) {
      try {
        const existing = await storage.getAccounts(userId);
        const found = existing.find(a => a.name === account.name);
        if (found && merge) {
          await storage.updateAccount(found.id, { balance: account.balance });
          importedAccounts++;
        } else if (!found) {
          await storage.createAccount(userId, { name: account.name, balance: account.balance });
          importedAccounts++;
        }
      } catch (err) {
        console.error('Error importing account:', err);
      }
    }

    // Import categories
    const categoryMap = new Map<string, number>();
    for (const category of categories) {
      try {
        const existing = await storage.getCategories(userId);
        const found = existing.find(c => c.name === category.name);
        if (!found) {
          const created = await storage.createCategory(userId, { 
            name: category.name,
            type: category.type || 'expense'
          });
          categoryMap.set(category.name, created.id);
          importedCategories++;
        } else if (merge) {
          categoryMap.set(category.name, found.id);
        }
      } catch (err) {
        console.error('Error importing category:', err);
      }
    }

    // Import subcategories
    const subCategoryMap = new Map<string, number>();
    for (const subCategory of subCategories) {
      try {
        const categoryName = categories.find(c => c.id === subCategory.categoryId)?.name;
        if (categoryName) {
          const newCategoryId = categoryMap.get(categoryName);
          if (newCategoryId) {
            const existing = await storage.getSubCategories(userId);
            const found = existing.find(s => s.name === subCategory.name && s.categoryId === newCategoryId);
            if (!found) {
              const created = await storage.createSubCategory(userId, { categoryId: newCategoryId, name: subCategory.name });
              subCategoryMap.set(`${categoryName}:${subCategory.name}`, created.id);
              importedSubCategories++;
            } else if (merge) {
              subCategoryMap.set(`${categoryName}:${subCategory.name}`, found.id);
            }
          }
        }
      } catch (err) {
        console.error('Error importing subcategory:', err);
      }
    }

    // Import transactions
    const userAccounts = await storage.getAccounts(userId);
    for (const transaction of transactions) {
      try {
        const account = userAccounts.find(a => a.name === (accounts.find(acc => acc.id === transaction.accountId)?.name));
        if (account) {
          let categoryId = null;
          let subCategoryId = null;

          if (transaction.categoryId) {
            const categoryName = categories.find(c => c.id === transaction.categoryId)?.name;
            if (categoryName) {
              categoryId = categoryMap.get(categoryName) || null;
            }
          }

          if (transaction.subCategoryId && categoryId) {
            const subCategoryName = subCategories.find(s => s.id === transaction.subCategoryId)?.name;
            const categoryName = categories.find(c => c.id === transaction.categoryId)?.name;
            if (subCategoryName && categoryName) {
              subCategoryId = subCategoryMap.get(`${categoryName}:${subCategoryName}`) || null;
            }
          }

          await storage.createTransaction(userId, {
            accountId: account.id,
            amount: transaction.amount,
            description: transaction.description,
            categoryId,
            subCategoryId,
            tags: transaction.tags || [],
            date: transaction.date,
          });
          importedTransactions++;
        }
      } catch (err) {
        console.error('Error importing transaction:', err);
      }
    }

    // Import recurring transactions
    for (const recurringTransaction of recurringTransactions) {
      try {
        const account = userAccounts.find(a => a.name === (accounts.find(acc => acc.id === recurringTransaction.accountId)?.name));
        if (account) {
          let categoryId = null;
          let subCategoryId = null;

          if (recurringTransaction.categoryId) {
            const categoryName = categories.find(c => c.id === recurringTransaction.categoryId)?.name;
            if (categoryName) {
              categoryId = categoryMap.get(categoryName) || null;
            }
          }

          if (recurringTransaction.subCategoryId && categoryId) {
            const subCategoryName = subCategories.find(s => s.id === recurringTransaction.subCategoryId)?.name;
            const categoryName = categories.find(c => c.id === recurringTransaction.categoryId)?.name;
            if (subCategoryName && categoryName) {
              subCategoryId = subCategoryMap.get(`${categoryName}:${subCategoryName}`) || null;
            }
          }

          await storage.createRecurringTransaction(userId, {
            accountId: account.id,
            amount: recurringTransaction.amount,
            description: recurringTransaction.description,
            categoryId,
            subCategoryId,
            frequency: recurringTransaction.frequency,
            startDate: recurringTransaction.startDate,
            endDate: recurringTransaction.endDate || null,
            nextDueDate: recurringTransaction.nextDueDate,
            isActive: recurringTransaction.isActive !== undefined ? recurringTransaction.isActive : true,
          });
          importedRecurringTransactions++;
        }
      } catch (err) {
        console.error('Error importing recurring transaction:', err);
      }
    }

    await createAuditLog(userId, 'import', 'budget', undefined, { 
      accounts: importedAccounts,
      categories: importedCategories,
      transactions: importedTransactions,
      merge,
    }, req);
    logBackend('IMPORT_BUDGET', 'success', { 
      accounts: importedAccounts,
      categories: importedCategories,
      subCategories: importedSubCategories,
      transactions: importedTransactions,
      recurringTransactions: importedRecurringTransactions,
    });
    res.json({
      imported: {
        accounts: importedAccounts,
        categories: importedCategories,
        subCategories: importedSubCategories,
        transactions: importedTransactions,
        recurringTransactions: importedRecurringTransactions,
      },
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      logBackend('IMPORT_BUDGET', 'error', { validation: err.errors[0].message });
      return res.status(400).json({ message: err.errors[0].message });
    }
    logBackend('IMPORT_BUDGET', 'error', { error: String(err) });
    res.status(500).json({ message: err instanceof Error ? err.message : 'Server error' });
  }
});

}