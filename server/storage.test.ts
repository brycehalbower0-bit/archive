import { test, describe } from "node:test";
import assert from "node:assert";
import { storage } from "./storage";
import type { CreateAccountRequest, CreateCategoryRequest, CreateSubCategoryRequest, CreateTransactionRequest, UpdateTransactionRequest } from "@shared/schema";

// Set test environment
process.env.NODE_ENV = "test";

describe("Transaction Storage Tests", () => {
  let userId1: number;
  let userId2: number;
  let account1Id: number;
  let account2Id: number;
  let category1Id: number;
  let subCategory1Id: number;

  test.before(async () => {
    await storage.ensureInitialized();
    
    // Create test users
    const user1 = await storage.createUser({ username: "testuser1", password: "pass1", role: "user" });
    const user2 = await storage.createUser({ username: "testuser2", password: "pass2", role: "user" });
    userId1 = user1.id;
    userId2 = user2.id;

    // Create test accounts
    const account1 = await storage.createAccount(userId1, { name: "Test Account 1", balance: 1000 });
    const account2 = await storage.createAccount(userId2, { name: "Test Account 2", balance: 500 });
    account1Id = account1.id;
    account2Id = account2.id;

    // Create test categories
    const category1 = await storage.createCategory(userId1, { name: "Food" });
    category1Id = category1.id;

    // Create test subcategory
    const subCategory1 = await storage.createSubCategory(userId1, { categoryId: category1Id, name: "Groceries" });
    subCategory1Id = subCategory1.id;
  });

  describe("Transaction Creation", () => {
    test("should create an expense transaction and update account balance", async () => {
      const transaction: CreateTransactionRequest = {
        accountId: account1Id,
        amount: -50.00,
        description: "Grocery shopping",
        categoryId: category1Id,
        subCategoryId: subCategory1Id,
        date: new Date().toISOString().split('T')[0],
      };

      const created = await storage.createTransaction(userId1, transaction);
      
      assert.strictEqual(created.amount, -50.00);
      assert.strictEqual(created.description, "Grocery shopping");
      assert.strictEqual(created.categoryId, category1Id);
      assert.strictEqual(created.subCategoryId, subCategory1Id);

      // Verify account balance was updated
      const account = await storage.getAccount(account1Id);
      assert.strictEqual(account?.balance, 950.00); // 1000 - 50
    });

    test("should create an income transaction and update account balance", async () => {
      const transaction: CreateTransactionRequest = {
        accountId: account1Id,
        amount: 200.00,
        description: "Salary",
        date: new Date().toISOString().split('T')[0],
      };

      const created = await storage.createTransaction(userId1, transaction);
      
      assert.strictEqual(created.amount, 200.00);
      assert.strictEqual(created.description, "Salary");

      // Verify account balance was updated
      const account = await storage.getAccount(account1Id);
      assert.strictEqual(account?.balance, 1150.00); // 950 + 200
    });

    test("should reject transaction with non-existent account", async () => {
      const transaction: CreateTransactionRequest = {
        accountId: 99999,
        amount: -50.00,
        description: "Test",
        date: new Date().toISOString().split('T')[0],
      };

      await assert.rejects(
        async () => await storage.createTransaction(userId1, transaction),
        /Account with id 99999 not found/
      );
    });

    test("should reject transaction with account belonging to different user", async () => {
      const transaction: CreateTransactionRequest = {
        accountId: account2Id, // Belongs to userId2
        amount: -50.00,
        description: "Unauthorized",
        date: new Date().toISOString().split('T')[0],
      };

      await assert.rejects(
        async () => await storage.createTransaction(userId1, transaction),
        /Account does not belong to user/
      );
    });

    test("should reject transaction with non-existent category", async () => {
      const transaction: CreateTransactionRequest = {
        accountId: account1Id,
        amount: -50.00,
        description: "Test",
        categoryId: 99999,
        date: new Date().toISOString().split('T')[0],
      };

      await assert.rejects(
        async () => await storage.createTransaction(userId1, transaction),
        /Category not found or does not belong to user/
      );
    });

    test("should reject transaction with non-existent subcategory", async () => {
      const transaction: CreateTransactionRequest = {
        accountId: account1Id,
        amount: -50.00,
        description: "Test",
        categoryId: category1Id,
        subCategoryId: 99999,
        date: new Date().toISOString().split('T')[0],
      };

      await assert.rejects(
        async () => await storage.createTransaction(userId1, transaction),
        /Sub-category not found or does not belong to user/
      );
    });

    test("should reject transaction with subcategory not belonging to category", async () => {
      // Create another category
      const category2 = await storage.createCategory(userId1, { name: "Transport" });
      
      const transaction: CreateTransactionRequest = {
        accountId: account1Id,
        amount: -50.00,
        description: "Test",
        categoryId: category2.id, // Wrong category
        subCategoryId: subCategory1Id, // Belongs to category1Id
        date: new Date().toISOString().split('T')[0],
      };

      await assert.rejects(
        async () => await storage.createTransaction(userId1, transaction),
        /Sub-category does not belong to the specified category/
      );
    });

    test("should auto-set category when subcategory is provided without category", async () => {
      const transaction: CreateTransactionRequest = {
        accountId: account1Id,
        amount: -30.00,
        description: "Auto category test",
        categoryId: null, // Not provided
        subCategoryId: subCategory1Id, // But subcategory is provided
        date: new Date().toISOString().split('T')[0],
      };

      const created = await storage.createTransaction(userId1, transaction);
      
      // Category should be auto-set from subcategory
      assert.strictEqual(created.categoryId, category1Id);
      assert.strictEqual(created.subCategoryId, subCategory1Id);
    });
  });

  describe("Transaction Updates", () => {
    let transactionId: number;

    test.before(async () => {
      // Create a transaction to update
      const transaction: CreateTransactionRequest = {
        accountId: account1Id,
        amount: -100.00,
        description: "Original transaction",
        categoryId: category1Id,
        date: new Date().toISOString().split('T')[0],
      };
      const created = await storage.createTransaction(userId1, transaction);
      transactionId = created.id;
    });

    test("should update transaction amount and adjust account balance", async () => {
      const accountBefore = await storage.getAccount(account1Id);
      const balanceBefore = accountBefore?.balance || 0;

      const updates: UpdateTransactionRequest = {
        amount: -150.00, // Changed from -100 to -150
      };

      const updated = await storage.updateTransaction(transactionId, updates);
      assert.strictEqual(updated.amount, -150.00);

      // Verify account balance: should subtract 50 more (150 - 100)
      const accountAfter = await storage.getAccount(account1Id);
      assert.strictEqual(accountAfter?.balance, balanceBefore - 50);
    });

    test("should update transaction account and adjust both account balances", async () => {
      // Create another account for user1
      const account3 = await storage.createAccount(userId1, { name: "Test Account 3", balance: 2000 });
      
      const account1Before = await storage.getAccount(account1Id);
      const account3Before = await storage.getAccount(account3.id);
      const balance1Before = account1Before?.balance || 0;
      const balance3Before = account3Before?.balance || 0;

      const transaction = await storage.getTransaction(transactionId);
      const transactionAmount = transaction?.amount || 0;

      const updates: UpdateTransactionRequest = {
        accountId: account3.id,
      };

      const updated = await storage.updateTransaction(transactionId, updates);
      assert.strictEqual(updated.accountId, account3.id);

      // Account1 should have the transaction amount added back (reversed)
      const account1After = await storage.getAccount(account1Id);
      assert.strictEqual(account1After?.balance, balance1Before - transactionAmount);

      // Account3 should have the transaction amount subtracted
      const account3After = await storage.getAccount(account3.id);
      assert.strictEqual(account3After?.balance, balance3Before + transactionAmount);
    });

    test("should reject update with account belonging to different user", async () => {
      const updates: UpdateTransactionRequest = {
        accountId: account2Id, // Belongs to userId2
      };

      await assert.rejects(
        async () => await storage.updateTransaction(transactionId, updates),
        /Account does not belong to user/
      );
    });

    test("should reject update with non-existent category", async () => {
      const updates: UpdateTransactionRequest = {
        categoryId: 99999,
      };

      await assert.rejects(
        async () => await storage.updateTransaction(transactionId, updates),
        /Category not found or does not belong to user/
      );
    });

    test("should clear subcategory when category is set to null", async () => {
      // First set a subcategory
      const updates1: UpdateTransactionRequest = {
        categoryId: category1Id,
        subCategoryId: subCategory1Id,
      };
      await storage.updateTransaction(transactionId, updates1);

      // Now set category to null
      const updates2: UpdateTransactionRequest = {
        categoryId: null,
      };
      const updated = await storage.updateTransaction(transactionId, updates2);
      
      assert.strictEqual(updated.categoryId, null);
      assert.strictEqual(updated.subCategoryId, null);
    });

    test("should auto-set category when subcategory is provided without category in update", async () => {
      // First clear category
      await storage.updateTransaction(transactionId, { categoryId: null });

      // Now set subcategory without category
      const updates: UpdateTransactionRequest = {
        subCategoryId: subCategory1Id,
      };

      const updated = await storage.updateTransaction(transactionId, updates);
      
      // Category should be auto-set from subcategory
      assert.strictEqual(updated.categoryId, category1Id);
      assert.strictEqual(updated.subCategoryId, subCategory1Id);
    });
  });

  describe("Transaction Deletion", () => {
    let transactionId: number;

    test.before(async () => {
      const transaction: CreateTransactionRequest = {
        accountId: account1Id,
        amount: -75.00,
        description: "Transaction to delete",
        date: new Date().toISOString().split('T')[0],
      };
      const created = await storage.createTransaction(userId1, transaction);
      transactionId = created.id;
    });

    test("should delete transaction and restore account balance", async () => {
      const accountBefore = await storage.getAccount(account1Id);
      const balanceBefore = accountBefore?.balance || 0;

      await storage.deleteTransaction(transactionId);

      // Verify transaction is deleted
      const deleted = await storage.getTransaction(transactionId);
      assert.strictEqual(deleted, undefined);

      // Verify account balance was restored (transaction amount added back)
      const accountAfter = await storage.getAccount(account1Id);
      assert.strictEqual(accountAfter?.balance, balanceBefore + 75.00);
    });
  });

  describe("Account Balance Integrity", () => {
    test("should maintain correct balance through multiple transactions", async () => {
      // Create a fresh account
      const testAccount = await storage.createAccount(userId1, { name: "Balance Test", balance: 1000 });
      
      // Create multiple transactions
      await storage.createTransaction(userId1, {
        accountId: testAccount.id,
        amount: -50.00,
        description: "Expense 1",
        date: new Date().toISOString().split('T')[0],
      });
      
      await storage.createTransaction(userId1, {
        accountId: testAccount.id,
        amount: 200.00,
        description: "Income 1",
        date: new Date().toISOString().split('T')[0],
      });
      
      await storage.createTransaction(userId1, {
        accountId: testAccount.id,
        amount: -25.00,
        description: "Expense 2",
        date: new Date().toISOString().split('T')[0],
      });

      // Verify final balance: 1000 - 50 + 200 - 25 = 1125
      const account = await storage.getAccount(testAccount.id);
      assert.strictEqual(account?.balance, 1125.00);
    });

    test("should handle transaction update that changes amount and account correctly", async () => {
      const accountA = await storage.createAccount(userId1, { name: "Account A", balance: 1000 });
      const accountB = await storage.createAccount(userId1, { name: "Account B", balance: 500 });

      // Create transaction in account A
      const transaction = await storage.createTransaction(userId1, {
        accountId: accountA.id,
        amount: -100.00,
        description: "Test",
        date: new Date().toISOString().split('T')[0],
      });

      // Update: change both account and amount
      await storage.updateTransaction(transaction.id, {
        accountId: accountB.id,
        amount: -150.00,
      });

      // Account A should be: 1000 - 100 (original) + 100 (reversed) = 1000
      const accountAAfter = await storage.getAccount(accountA.id);
      assert.strictEqual(accountAAfter?.balance, 1000.00);

      // Account B should be: 500 - 150 (new transaction) = 350
      const accountBAfter = await storage.getAccount(accountB.id);
      assert.strictEqual(accountBAfter?.balance, 350.00);
    });
  });

  describe("Edge Cases and Bug Prevention", () => {
    test("should handle zero amount transactions", async () => {
      const testAccount = await storage.createAccount(userId1, { name: "Zero Test", balance: 1000 });
      
      const transaction = await storage.createTransaction(userId1, {
        accountId: testAccount.id,
        amount: 0.00,
        description: "Zero transaction",
        date: new Date().toISOString().split('T')[0],
      });

      assert.strictEqual(transaction.amount, 0.00);
      
      // Balance should remain unchanged
      const account = await storage.getAccount(testAccount.id);
      assert.strictEqual(account?.balance, 1000.00);
    });

    test("should handle very large amounts", async () => {
      const testAccount = await storage.createAccount(userId1, { name: "Large Test", balance: 0 });
      
      const transaction = await storage.createTransaction(userId1, {
        accountId: testAccount.id,
        amount: 999999.99,
        description: "Large amount",
        date: new Date().toISOString().split('T')[0],
      });

      assert.strictEqual(transaction.amount, 999999.99);
      
      const account = await storage.getAccount(testAccount.id);
      assert.strictEqual(account?.balance, 999999.99);
    });

    test("should handle negative account balances", async () => {
      const testAccount = await storage.createAccount(userId1, { name: "Negative Test", balance: 100 });
      
      // Create transaction that makes balance negative
      await storage.createTransaction(userId1, {
        accountId: testAccount.id,
        amount: -150.00,
        description: "Overdraft",
        date: new Date().toISOString().split('T')[0],
      });

      const account = await storage.getAccount(testAccount.id);
      assert.strictEqual(account?.balance, -50.00);
    });

    test("should handle updating transaction with same account and amount (no-op)", async () => {
      const testAccount = await storage.createAccount(userId1, { name: "No-op Test", balance: 1000 });
      
      const transaction = await storage.createTransaction(userId1, {
        accountId: testAccount.id,
        amount: -50.00,
        description: "Test",
        date: new Date().toISOString().split('T')[0],
      });

      const balanceBefore = (await storage.getAccount(testAccount.id))?.balance || 0;

      // Update with same values
      await storage.updateTransaction(transaction.id, {
        accountId: testAccount.id,
        amount: -50.00,
      });

      // Balance should remain the same
      const balanceAfter = (await storage.getAccount(testAccount.id))?.balance || 0;
      assert.strictEqual(balanceAfter, balanceBefore);
    });

    test("should handle updating only description without affecting balance", async () => {
      const testAccount = await storage.createAccount(userId1, { name: "Description Test", balance: 1000 });
      
      const transaction = await storage.createTransaction(userId1, {
        accountId: testAccount.id,
        amount: -50.00,
        description: "Original",
        date: new Date().toISOString().split('T')[0],
      });

      const balanceBefore = (await storage.getAccount(testAccount.id))?.balance || 0;

      // Update only description
      const updated = await storage.updateTransaction(transaction.id, {
        description: "Updated description",
      });

      assert.strictEqual(updated.description, "Updated description");
      assert.strictEqual(updated.amount, -50.00);

      // Balance should remain unchanged
      const balanceAfter = (await storage.getAccount(testAccount.id))?.balance || 0;
      assert.strictEqual(balanceAfter, balanceBefore);
    });

    test("should handle deleting non-existent transaction gracefully", async () => {
      await assert.rejects(
        async () => await storage.deleteTransaction(99999),
        /Transaction with id 99999 not found/
      );
    });

    test("should handle updating non-existent transaction gracefully", async () => {
      await assert.rejects(
        async () => await storage.updateTransaction(99999, { description: "Test" }),
        /Transaction with id 99999 not found/
      );
    });

    test("should handle transaction with null category and subcategory", async () => {
      const testAccount = await storage.createAccount(userId1, { name: "Null Category Test", balance: 1000 });
      
      const transaction = await storage.createTransaction(userId1, {
        accountId: testAccount.id,
        amount: -50.00,
        description: "Uncategorized",
        categoryId: null,
        subCategoryId: null,
        date: new Date().toISOString().split('T')[0],
      });

      assert.strictEqual(transaction.categoryId, null);
      assert.strictEqual(transaction.subCategoryId, null);
    });

    test("should handle updating transaction to remove category and subcategory", async () => {
      const testAccount = await storage.createAccount(userId1, { name: "Remove Category Test", balance: 1000 });
      
      // Create with category
      const transaction = await storage.createTransaction(userId1, {
        accountId: testAccount.id,
        amount: -50.00,
        description: "Categorized",
        categoryId: category1Id,
        subCategoryId: subCategory1Id,
        date: new Date().toISOString().split('T')[0],
      });

      assert.strictEqual(transaction.categoryId, category1Id);

      // Remove category
      const updated = await storage.updateTransaction(transaction.id, {
        categoryId: null,
      });

      assert.strictEqual(updated.categoryId, null);
      assert.strictEqual(updated.subCategoryId, null);
    });

    test("should handle multiple rapid transactions on same account", async () => {
      const testAccount = await storage.createAccount(userId1, { name: "Rapid Test", balance: 1000 });
      
      // Create multiple transactions rapidly
      const promises = [];
      for (let i = 0; i < 10; i++) {
        promises.push(storage.createTransaction(userId1, {
          accountId: testAccount.id,
          amount: -10.00,
          description: `Transaction ${i}`,
          date: new Date().toISOString().split('T')[0],
        }));
      }
      
      await Promise.all(promises);

      // Final balance should be: 1000 - (10 * 10) = 900
      const account = await storage.getAccount(testAccount.id);
      assert.strictEqual(account?.balance, 900.00);
    });
  });
});
