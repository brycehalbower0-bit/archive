import { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { 
  Wallet, 
  Plus, 
  Trash2, 
  Edit, 
  TrendingUp, 
  TrendingDown,
  DollarSign,
  PieChart,
  LineChart
} from "lucide-react";
import { PieChart as RechartsPieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend, LineChart as RechartsLineChart, Line, XAxis, YAxis, CartesianGrid } from "recharts";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Account, Category, SubCategory, Transaction } from "@shared/schema";

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d', '#ffc658', '#ff7300'];

export default function BudgetPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [subCategories, setSubCategories] = useState<SubCategory[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  const [accountDialogOpen, setAccountDialogOpen] = useState(false);
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [subCategoryDialogOpen, setSubCategoryDialogOpen] = useState(false);
  const [transactionDialogOpen, setTransactionDialogOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [selectedCategoryForSub, setSelectedCategoryForSub] = useState<number | null>(null);

  // Form states
  const [accountForm, setAccountForm] = useState({ name: "", balance: 0 });
  const [categoryForm, setCategoryForm] = useState({ name: "" });
  const [subCategoryForm, setSubCategoryForm] = useState({ categoryId: 0, name: "" });
  const [transactionForm, setTransactionForm] = useState({
    accountId: 0,
    amount: 0,
    description: "",
    categoryId: null as number | null,
    subCategoryId: null as number | null,
    date: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user]);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [accountsRes, categoriesRes, subCategoriesRes, transactionsRes] = await Promise.all([
        apiRequest("GET", "/api/finance/accounts"),
        apiRequest("GET", "/api/finance/categories"),
        apiRequest("GET", "/api/finance/sub-categories"),
        apiRequest("GET", "/api/finance/transactions"),
      ]);

      if (accountsRes.ok) setAccounts(await accountsRes.json());
      if (categoriesRes.ok) setCategories(await categoriesRes.json());
      if (subCategoriesRes.ok) setSubCategories(await subCategoriesRes.json());
      if (transactionsRes.ok) setTransactions(await transactionsRes.json());
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load data",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateAccount = async () => {
    try {
      const res = await apiRequest("POST", "/api/finance/accounts", accountForm);
      if (res.ok) {
        const account = await res.json();
        setAccounts([...accounts, account]);
        setAccountForm({ name: "", balance: 0 });
        setAccountDialogOpen(false);
        toast({ title: "Success", description: "Account created successfully" });
      } else {
        throw new Error("Failed to create account");
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create account",
        variant: "destructive",
      });
    }
  };

  const handleUpdateAccount = async () => {
    if (!editingAccount) return;
    try {
      const res = await apiRequest("PUT", `/api/finance/accounts/${editingAccount.id}`, accountForm);
      if (res.ok) {
        const updated = await res.json();
        setAccounts(accounts.map(a => a.id === editingAccount.id ? updated : a));
        setEditingAccount(null);
        setAccountForm({ name: "", balance: 0 });
        setAccountDialogOpen(false);
        toast({ title: "Success", description: "Account updated successfully" });
        await loadData(); // Reload to get updated balance
      } else {
        throw new Error("Failed to update account");
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update account",
        variant: "destructive",
      });
    }
  };

  const handleDeleteAccount = async (id: number) => {
    if (!confirm("Are you sure you want to delete this account? All transactions will be deleted.")) return;
    try {
      const res = await apiRequest("DELETE", `/api/finance/accounts/${id}`);
      if (res.ok) {
        setAccounts(accounts.filter(a => a.id !== id));
        setTransactions(transactions.filter(t => t.accountId !== id));
        toast({ title: "Success", description: "Account deleted successfully" });
      } else {
        throw new Error("Failed to delete account");
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete account",
        variant: "destructive",
      });
    }
  };

  const handleCreateCategory = async () => {
    try {
      const res = await apiRequest("POST", "/api/finance/categories", categoryForm);
      if (res.ok) {
        const category = await res.json();
        setCategories([...categories, category]);
        setCategoryForm({ name: "" });
        setCategoryDialogOpen(false);
        toast({ title: "Success", description: "Category created successfully" });
      } else {
        throw new Error("Failed to create category");
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create category",
        variant: "destructive",
      });
    }
  };

  const handleDeleteCategory = async (id: number) => {
    if (!confirm("Are you sure you want to delete this category? All sub-categories will be deleted.")) return;
    try {
      const res = await apiRequest("DELETE", `/api/finance/categories/${id}`);
      if (res.ok) {
        setCategories(categories.filter(c => c.id !== id));
        setSubCategories(subCategories.filter(s => s.categoryId !== id));
        toast({ title: "Success", description: "Category deleted successfully" });
      } else {
        throw new Error("Failed to delete category");
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete category",
        variant: "destructive",
      });
    }
  };

  const handleCreateSubCategory = async () => {
    try {
      const res = await apiRequest("POST", "/api/finance/sub-categories", subCategoryForm);
      if (res.ok) {
        const subCategory = await res.json();
        setSubCategories([...subCategories, subCategory]);
        setSubCategoryForm({ categoryId: 0, name: "" });
        setSubCategoryDialogOpen(false);
        toast({ title: "Success", description: "Sub-category created successfully" });
      } else {
        throw new Error("Failed to create sub-category");
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create sub-category",
        variant: "destructive",
      });
    }
  };

  const handleDeleteSubCategory = async (id: number) => {
    if (!confirm("Are you sure you want to delete this sub-category?")) return;
    try {
      const res = await apiRequest("DELETE", `/api/finance/sub-categories/${id}`);
      if (res.ok) {
        setSubCategories(subCategories.filter(s => s.id !== id));
        toast({ title: "Success", description: "Sub-category deleted successfully" });
      } else {
        throw new Error("Failed to delete sub-category");
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete sub-category",
        variant: "destructive",
      });
    }
  };

  const handleCreateTransaction = async () => {
    try {
      const res = await apiRequest("POST", "/api/finance/transactions", transactionForm);
      if (res.ok) {
        const transaction = await res.json();
        setTransactions([transaction, ...transactions]);
        setTransactionForm({
          accountId: 0,
          amount: 0,
          description: "",
          categoryId: null,
          subCategoryId: null,
          date: new Date().toISOString().split('T')[0],
        });
        setTransactionDialogOpen(false);
        toast({ title: "Success", description: "Transaction created successfully" });
        await loadData(); // Reload to get updated account balances
      } else {
        throw new Error("Failed to create transaction");
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create transaction",
        variant: "destructive",
      });
    }
  };

  const handleUpdateTransaction = async () => {
    if (!editingTransaction) return;
    try {
      const res = await apiRequest("PUT", `/api/finance/transactions/${editingTransaction.id}`, transactionForm);
      if (res.ok) {
        const updated = await res.json();
        setTransactions(transactions.map(t => t.id === editingTransaction.id ? updated : t));
        setEditingTransaction(null);
        setTransactionForm({
          accountId: 0,
          amount: 0,
          description: "",
          categoryId: null,
          subCategoryId: null,
          date: new Date().toISOString().split('T')[0],
        });
        setTransactionDialogOpen(false);
        toast({ title: "Success", description: "Transaction updated successfully" });
        await loadData(); // Reload to get updated account balances
      } else {
        throw new Error("Failed to update transaction");
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update transaction",
        variant: "destructive",
      });
    }
  };

  const handleDeleteTransaction = async (id: number) => {
    if (!confirm("Are you sure you want to delete this transaction?")) return;
    try {
      const res = await apiRequest("DELETE", `/api/finance/transactions/${id}`);
      if (res.ok) {
        setTransactions(transactions.filter(t => t.id !== id));
        toast({ title: "Success", description: "Transaction deleted successfully" });
        await loadData(); // Reload to get updated account balances
      } else {
        throw new Error("Failed to delete transaction");
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete transaction",
        variant: "destructive",
      });
    }
  };

  // Chart data calculations
  const expenseTransactions = useMemo(() => {
    return transactions.filter(t => t.amount < 0);
  }, [transactions]);

  const categorySpendingData = useMemo(() => {
    const categoryMap = new Map<number, number>();
    expenseTransactions.forEach(trans => {
      if (trans.categoryId) {
        const current = categoryMap.get(trans.categoryId) || 0;
        categoryMap.set(trans.categoryId, current + Math.abs(trans.amount));
      }
    });
    
    return Array.from(categoryMap.entries()).map(([categoryId, amount]) => {
      const category = categories.find(c => c.id === categoryId);
      return {
        name: category?.name || "Uncategorized",
        value: amount,
      };
    }).sort((a, b) => b.value - a.value);
  }, [expenseTransactions, categories]);

  const spendingOverTimeData = useMemo(() => {
    const dateMap = new Map<string, number>();
    expenseTransactions.forEach(trans => {
      const date = trans.date.split('T')[0];
      const current = dateMap.get(date) || 0;
      dateMap.set(date, current + Math.abs(trans.amount));
    });
    
    return Array.from(dateMap.entries())
      .map(([date, amount]) => ({ date, amount }))
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-30); // Last 30 days
  }, [expenseTransactions]);

  const totalBalance = useMemo(() => {
    return accounts.reduce((sum, acc) => sum + acc.balance, 0);
  }, [accounts]);

  const totalExpenses = useMemo(() => {
    return expenseTransactions.reduce((sum, trans) => sum + Math.abs(trans.amount), 0);
  }, [expenseTransactions]);

  const totalIncome = useMemo(() => {
    return transactions.filter(t => t.amount > 0).reduce((sum, trans) => sum + trans.amount, 0);
  }, [transactions]);

  const getCategorySubCategories = (categoryId: number) => {
    return subCategories.filter(s => s.categoryId === categoryId);
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-6 flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Wallet className="h-6 w-6 text-primary" />
          <h1 className="text-3xl font-bold">Budget Manager</h1>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Balance</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalBalance.toFixed(2)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Income</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">${totalIncome.toFixed(2)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Expenses</CardTitle>
            <TrendingDown className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">${totalExpenses.toFixed(2)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Net Savings</CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${totalIncome - totalExpenses >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              ${(totalIncome - totalExpenses).toFixed(2)}
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="accounts" className="space-y-4">
        <TabsList>
          <TabsTrigger value="accounts">Accounts</TabsTrigger>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
          <TabsTrigger value="categories">Categories</TabsTrigger>
          <TabsTrigger value="charts">Charts</TabsTrigger>
        </TabsList>

        <TabsContent value="accounts" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Accounts</CardTitle>
                  <CardDescription>Manage your financial accounts</CardDescription>
                </div>
                <Dialog open={accountDialogOpen} onOpenChange={setAccountDialogOpen}>
                  <DialogTrigger asChild>
                    <Button onClick={() => {
                      setEditingAccount(null);
                      setAccountForm({ name: "", balance: 0 });
                    }}>
                      <Plus className="h-4 w-4 mr-2" />
                      Add Account
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>{editingAccount ? "Edit Account" : "Create Account"}</DialogTitle>
                      <DialogDescription>
                        {editingAccount ? "Update account information" : "Add a new financial account"}
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label htmlFor="account-name">Account Name</Label>
                        <Input
                          id="account-name"
                          value={accountForm.name}
                          onChange={(e) => setAccountForm({ ...accountForm, name: e.target.value })}
                          placeholder="e.g., Checking Account"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="account-balance">Initial Balance</Label>
                        <Input
                          id="account-balance"
                          type="number"
                          step="0.01"
                          value={accountForm.balance}
                          onChange={(e) => setAccountForm({ ...accountForm, balance: parseFloat(e.target.value) || 0 })}
                          placeholder="0.00"
                        />
                      </div>
                      <Button
                        onClick={editingAccount ? handleUpdateAccount : handleCreateAccount}
                        className="w-full"
                        disabled={!accountForm.name}
                      >
                        {editingAccount ? "Update" : "Create"} Account
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Balance</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {accounts.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center text-muted-foreground">
                        No accounts yet. Create your first account to get started.
                      </TableCell>
                    </TableRow>
                  ) : (
                    accounts.map((account) => (
                      <TableRow key={account.id}>
                        <TableCell className="font-medium">{account.name}</TableCell>
                        <TableCell className={account.balance >= 0 ? "text-green-600" : "text-red-600"}>
                          ${account.balance.toFixed(2)}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setEditingAccount(account);
                                setAccountForm({ name: account.name, balance: account.balance });
                                setAccountDialogOpen(true);
                              }}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteAccount(account.id)}
                            >
                              <Trash2 className="h-4 w-4 text-red-600" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="transactions" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Transactions</CardTitle>
                  <CardDescription>Track your income and expenses</CardDescription>
                </div>
                <Dialog open={transactionDialogOpen} onOpenChange={setTransactionDialogOpen}>
                  <DialogTrigger asChild>
                    <Button onClick={() => {
                      setEditingTransaction(null);
                      setTransactionForm({
                        accountId: accounts[0]?.id || 0,
                        amount: 0,
                        description: "",
                        categoryId: null,
                        subCategoryId: null,
                        date: new Date().toISOString().split('T')[0],
                      });
                    }}>
                      <Plus className="h-4 w-4 mr-2" />
                      Add Transaction
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-md">
                    <DialogHeader>
                      <DialogTitle>{editingTransaction ? "Edit Transaction" : "Create Transaction"}</DialogTitle>
                      <DialogDescription>
                        {editingTransaction ? "Update transaction information" : "Record a new transaction"}
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label htmlFor="transaction-account">Account</Label>
                        <Select
                          value={transactionForm.accountId.toString()}
                          onValueChange={(value) => setTransactionForm({ ...transactionForm, accountId: parseInt(value) })}
                        >
                          <SelectTrigger id="transaction-account">
                            <SelectValue placeholder="Select account" />
                          </SelectTrigger>
                          <SelectContent>
                            {accounts.map((account) => (
                              <SelectItem key={account.id} value={account.id.toString()}>
                                {account.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="transaction-amount">Amount</Label>
                        <Input
                          id="transaction-amount"
                          type="number"
                          step="0.01"
                          value={transactionForm.amount}
                          onChange={(e) => setTransactionForm({ ...transactionForm, amount: parseFloat(e.target.value) || 0 })}
                          placeholder="Negative for expenses, positive for income"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="transaction-description">Description</Label>
                        <Input
                          id="transaction-description"
                          value={transactionForm.description}
                          onChange={(e) => setTransactionForm({ ...transactionForm, description: e.target.value })}
                          placeholder="e.g., Grocery shopping"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="transaction-category">Category</Label>
                        <Select
                          value={transactionForm.categoryId?.toString() || ""}
                          onValueChange={(value) => {
                            setTransactionForm({ 
                              ...transactionForm, 
                              categoryId: value ? parseInt(value) : null,
                              subCategoryId: null 
                            });
                          }}
                        >
                          <SelectTrigger id="transaction-category">
                            <SelectValue placeholder="Select category (optional)" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="">None</SelectItem>
                            {categories.map((category) => (
                              <SelectItem key={category.id} value={category.id.toString()}>
                                {category.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      {transactionForm.categoryId && (
                        <div className="space-y-2">
                          <Label htmlFor="transaction-subcategory">Sub-Category</Label>
                          <Select
                            value={transactionForm.subCategoryId?.toString() || ""}
                            onValueChange={(value) => setTransactionForm({ 
                              ...transactionForm, 
                              subCategoryId: value ? parseInt(value) : null 
                            })}
                          >
                            <SelectTrigger id="transaction-subcategory">
                              <SelectValue placeholder="Select sub-category (optional)" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="">None</SelectItem>
                              {getCategorySubCategories(transactionForm.categoryId).map((subCategory) => (
                                <SelectItem key={subCategory.id} value={subCategory.id.toString()}>
                                  {subCategory.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      )}
                      <div className="space-y-2">
                        <Label htmlFor="transaction-date">Date</Label>
                        <Input
                          id="transaction-date"
                          type="date"
                          value={transactionForm.date}
                          onChange={(e) => setTransactionForm({ ...transactionForm, date: e.target.value })}
                        />
                      </div>
                      <Button
                        onClick={editingTransaction ? handleUpdateTransaction : handleCreateTransaction}
                        className="w-full"
                        disabled={!transactionForm.description || !transactionForm.accountId}
                      >
                        {editingTransaction ? "Update" : "Create"} Transaction
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Account</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-muted-foreground">
                        No transactions yet. Create your first transaction to start tracking.
                      </TableCell>
                    </TableRow>
                  ) : (
                    transactions.map((transaction) => {
                      const account = accounts.find(a => a.id === transaction.accountId);
                      const category = categories.find(c => c.id === transaction.categoryId);
                      const subCategory = subCategories.find(s => s.id === transaction.subCategoryId);
                      
                      return (
                        <TableRow key={transaction.id}>
                          <TableCell>{new Date(transaction.date).toLocaleDateString()}</TableCell>
                          <TableCell>{account?.name || "Unknown"}</TableCell>
                          <TableCell>{transaction.description}</TableCell>
                          <TableCell>
                            {category ? (
                              <div>
                                <Badge variant="outline">{category.name}</Badge>
                                {subCategory && (
                                  <Badge variant="secondary" className="ml-2">{subCategory.name}</Badge>
                                )}
                              </div>
                            ) : (
                              <span className="text-muted-foreground">Uncategorized</span>
                            )}
                          </TableCell>
                          <TableCell className={`text-right font-medium ${transaction.amount >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {transaction.amount >= 0 ? '+' : ''}${transaction.amount.toFixed(2)}
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setEditingTransaction(transaction);
                                  setTransactionForm({
                                    accountId: transaction.accountId,
                                    amount: transaction.amount,
                                    description: transaction.description,
                                    categoryId: transaction.categoryId,
                                    subCategoryId: transaction.subCategoryId,
                                    date: transaction.date.split('T')[0],
                                  });
                                  setTransactionDialogOpen(true);
                                }}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeleteTransaction(transaction.id)}
                              >
                                <Trash2 className="h-4 w-4 text-red-600" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="categories" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Categories</CardTitle>
                    <CardDescription>Organize your spending</CardDescription>
                  </div>
                  <Dialog open={categoryDialogOpen} onOpenChange={setCategoryDialogOpen}>
                    <DialogTrigger asChild>
                      <Button size="sm" onClick={() => setCategoryForm({ name: "" })}>
                        <Plus className="h-4 w-4 mr-2" />
                        Add
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Create Category</DialogTitle>
                        <DialogDescription>Add a new spending category</DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4 py-4">
                        <div className="space-y-2">
                          <Label htmlFor="category-name">Category Name</Label>
                          <Input
                            id="category-name"
                            value={categoryForm.name}
                            onChange={(e) => setCategoryForm({ name: e.target.value })}
                            placeholder="e.g., Food, Transport"
                          />
                        </div>
                        <Button onClick={handleCreateCategory} className="w-full" disabled={!categoryForm.name}>
                          Create Category
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {categories.length === 0 ? (
                    <p className="text-center text-muted-foreground py-4">No categories yet</p>
                  ) : (
                    categories.map((category) => (
                      <div key={category.id} className="flex items-center justify-between p-2 border rounded">
                        <div>
                          <p className="font-medium">{category.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {getCategorySubCategories(category.id).length} sub-categories
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteCategory(category.id)}
                        >
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </Button>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Sub-Categories</CardTitle>
                    <CardDescription>Further organize spending</CardDescription>
                  </div>
                  <Dialog open={subCategoryDialogOpen} onOpenChange={setSubCategoryDialogOpen}>
                    <DialogTrigger asChild>
                      <Button size="sm" onClick={() => {
                        setSubCategoryForm({ categoryId: categories[0]?.id || 0, name: "" });
                        setSelectedCategoryForSub(null);
                      }}>
                        <Plus className="h-4 w-4 mr-2" />
                        Add
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Create Sub-Category</DialogTitle>
                        <DialogDescription>Add a sub-category under a category</DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4 py-4">
                        <div className="space-y-2">
                          <Label htmlFor="subcategory-category">Parent Category</Label>
                          <Select
                            value={subCategoryForm.categoryId.toString()}
                            onValueChange={(value) => setSubCategoryForm({ ...subCategoryForm, categoryId: parseInt(value) })}
                          >
                            <SelectTrigger id="subcategory-category">
                              <SelectValue placeholder="Select category" />
                            </SelectTrigger>
                            <SelectContent>
                              {categories.map((category) => (
                                <SelectItem key={category.id} value={category.id.toString()}>
                                  {category.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="subcategory-name">Sub-Category Name</Label>
                          <Input
                            id="subcategory-name"
                            value={subCategoryForm.name}
                            onChange={(e) => setSubCategoryForm({ ...subCategoryForm, name: e.target.value })}
                            placeholder="e.g., Groceries, Restaurants"
                          />
                        </div>
                        <Button onClick={handleCreateSubCategory} className="w-full" disabled={!subCategoryForm.name || !subCategoryForm.categoryId}>
                          Create Sub-Category
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {subCategories.length === 0 ? (
                    <p className="text-center text-muted-foreground py-4">No sub-categories yet</p>
                  ) : (
                    subCategories.map((subCategory) => {
                      const category = categories.find(c => c.id === subCategory.categoryId);
                      return (
                        <div key={subCategory.id} className="flex items-center justify-between p-2 border rounded">
                          <div>
                            <p className="font-medium">{subCategory.name}</p>
                            <p className="text-sm text-muted-foreground">{category?.name}</p>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteSubCategory(subCategory.id)}
                          >
                            <Trash2 className="h-4 w-4 text-red-600" />
                          </Button>
                        </div>
                      );
                    })
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="charts" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PieChart className="h-5 w-5" />
                  Spending by Category
                </CardTitle>
                <CardDescription>Visualize your expenses by category</CardDescription>
              </CardHeader>
              <CardContent>
                {categorySpendingData.length === 0 ? (
                  <div className="flex items-center justify-center h-64 text-muted-foreground">
                    No expense data to display. Add some transactions with categories to see the chart.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                    <RechartsPieChart>
                      <Pie
                        data={categorySpendingData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {categorySpendingData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value: number) => `$${value.toFixed(2)}`} />
                      <Legend />
                    </RechartsPieChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <LineChart className="h-5 w-5" />
                  Spending Over Time
                </CardTitle>
                <CardDescription>Track your expenses over the last 30 days</CardDescription>
              </CardHeader>
              <CardContent>
                {spendingOverTimeData.length === 0 ? (
                  <div className="flex items-center justify-center h-64 text-muted-foreground">
                    No expense data to display. Add some transactions to see the chart.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                    <RechartsLineChart data={spendingOverTimeData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" tickFormatter={(date) => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} />
                      <YAxis tickFormatter={(value) => `$${value}`} />
                      <Tooltip 
                        formatter={(value: number) => `$${value.toFixed(2)}`}
                        labelFormatter={(date) => new Date(date).toLocaleDateString()}
                      />
                      <Legend />
                      <Line type="monotone" dataKey="amount" stroke="#ef4444" strokeWidth={2} name="Expenses" />
                    </RechartsLineChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}