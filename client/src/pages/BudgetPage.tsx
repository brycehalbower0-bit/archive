import { useState, useEffect, useMemo, useRef } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { usePreferences } from "@/contexts/PreferencesContext";
import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { 
  Wallet, 
  Plus, 
  Trash2, 
  Edit, 
  TrendingUp, 
  TrendingDown,
  DollarSign,
  PieChart,
  LineChart,
  Search,
  Filter,
  Calendar,
  ArrowUpRight,
  ArrowDownRight,
  X,
  MoreVertical,
  ChevronDown,
  ChevronRight,
  ArrowLeft,
  Download,
  Upload,
  FileJson,
  FileSpreadsheet
} from "lucide-react";
import { PieChart as RechartsPieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend, LineChart as RechartsLineChart, Line, XAxis, YAxis, CartesianGrid } from "recharts";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Account, Category, SubCategory, Transaction } from "@shared/schema";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d', '#ffc658', '#ff7300', '#ff6b9d', '#c44569'];

export default function BudgetPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { t } = usePreferences();
  const isMobile = useIsMobile();
  const [, navigate] = useLocation();
  
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [subCategories, setSubCategories] = useState<SubCategory[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  const [accountDialogOpen, setAccountDialogOpen] = useState(false);
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [subCategoryDialogOpen, setSubCategoryDialogOpen] = useState(false);
  const [transactionDialogOpen, setTransactionDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'account' | 'category' | 'subcategory' | 'transaction'; id: number; name?: string } | null>(null);
  
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [transactionType, setTransactionType] = useState<'expense' | 'income'>('expense');
  const [expandedCategory, setExpandedCategory] = useState<number | null>(null);
  const [exportImportDialogOpen, setExportImportDialogOpen] = useState(false);
  const [importFormat, setImportFormat] = useState<'json' | 'csv'>('json');
  const [importMerge, setImportMerge] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Filter and search states
  const [searchQuery, setSearchQuery] = useState("");
  const [filterAccountId, setFilterAccountId] = useState<number | null>(null);
  const [filterCategoryId, setFilterCategoryId] = useState<number | null>(null);
  const [dateRange, setDateRange] = useState<'week' | 'month' | 'year' | 'all'>('month');
  const [chartDateRange, setChartDateRange] = useState<'week' | 'month' | 'year' | 'all'>('month');

  // Form states
  const [accountForm, setAccountForm] = useState({ name: "", balance: 0 });
  const [categoryForm, setCategoryForm] = useState({ name: "", type: 'expense' as 'income' | 'expense' });
  const [subCategoryForm, setSubCategoryForm] = useState({ categoryId: 0, name: "" });
  const [categoryViewType, setCategoryViewType] = useState<'all' | 'income' | 'expense'>('all');
  const [transactionForm, setTransactionForm] = useState({
    accountId: 0,
    amount: 0,
    description: "",
    categoryId: null as number | null,
    subCategoryId: null as number | null,
    tags: [] as string[],
    date: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    if (user) {
      loadData();
    } else {
      // If user is not authenticated, stop loading
      setIsLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]); // loadData is stable, no need to include it

  // Sync transactionType with editingTransaction when editing starts
  // This ensures transactionType is always correct even if state updates are batched
  useEffect(() => {
    if (editingTransaction) {
      const isIncome = editingTransaction.amount > 0;
      setTransactionType(isIncome ? 'income' : 'expense');
    }
  }, [editingTransaction]);

  const loadData = async () => {
    if (!user) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      const [accountsRes, categoriesRes, subCategoriesRes, transactionsRes] = await Promise.all([
        apiRequest("GET", "/api/finance/accounts"),
        apiRequest("GET", "/api/finance/categories"),
        apiRequest("GET", "/api/finance/sub-categories"),
        apiRequest("GET", "/api/finance/transactions"),
      ]);

      // apiRequest throws on non-OK responses, so if we get here, all responses are OK
      // With cache: "no-store", 304 responses are prevented, so we always get fresh data
      setAccounts(await accountsRes.json());
      setCategories(await categoriesRes.json());
      setSubCategories(await subCategoriesRes.json());
      setTransactions(await transactionsRes.json());
    } catch (error: any) {
      console.error("Failed to load budget data:", error);
      // Clear data on error to show empty state
      setAccounts([]);
      setCategories([]);
      setSubCategories([]);
      setTransactions([]);
      
      const errorMessage = error?.message || "Failed to load data";
      const isAuthError = errorMessage.includes("401") || 
                         errorMessage.includes("Not authenticated") ||
                         errorMessage.includes("403");
      
      if (isAuthError) {
        toast({
          title: t("messages.authenticationError"),
          description: t("messages.authRequired.description"),
          variant: "destructive",
        });
      } else {
        toast({
          title: t("common.error"),
          description: errorMessage,
          variant: "destructive",
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateAccount = async () => {
    try {
      // apiRequest throws on non-OK responses, so if we get here, the request succeeded
      const res = await apiRequest("POST", "/api/finance/accounts", accountForm);
      const account = await res.json();
      setAccounts([...accounts, account]);
      setAccountForm({ name: "", balance: 0 });
      setAccountDialogOpen(false);
      toast({ title: t("common.success"), description: t("messages.accountCreated") });
      await loadData();
    } catch (error: any) {
      toast({
        title: t("common.error"),
        description: error?.message || t("messages.failedCreateAccount"),
        variant: "destructive",
      });
    }
  };

  const handleUpdateAccount = async () => {
    if (!editingAccount) return;
    try {
      // apiRequest throws on non-OK responses, so if we get here, the request succeeded
      await apiRequest("PUT", `/api/finance/accounts/${editingAccount.id}`, accountForm);
      await loadData();
      setEditingAccount(null);
      setAccountForm({ name: "", balance: 0 });
      setAccountDialogOpen(false);
      toast({ title: t("common.success"), description: t("messages.accountUpdated") });
    } catch (error: any) {
      toast({
        title: t("common.error"),
        description: error?.message || t("messages.failedUpdateAccount"),
        variant: "destructive",
      });
    }
  };

  const handleDeleteAccount = async (id: number) => {
    try {
      // apiRequest throws on non-OK responses, so if we get here, the request succeeded
      await apiRequest("DELETE", `/api/finance/accounts/${id}`);
      await loadData();
      toast({ title: t("common.success"), description: t("messages.accountDeleted") });
    } catch (error: any) {
      toast({
        title: t("common.error"),
        description: error?.message || t("messages.failedDeleteAccount"),
        variant: "destructive",
      });
    }
  };

  const handleCreateCategory = async () => {
    try {
      // apiRequest throws on non-OK responses, so if we get here, the request succeeded
      await apiRequest("POST", "/api/finance/categories", {
        name: categoryForm.name,
        type: categoryForm.type,
      });
      await loadData();
      setCategoryForm({ name: "", type: 'expense' });
      setCategoryDialogOpen(false);
      toast({ title: t("common.success"), description: t("messages.categoryCreated") });
    } catch (error: any) {
      toast({
        title: t("common.error"),
        description: error?.message || t("messages.failedCreateCategory"),
        variant: "destructive",
      });
    }
  };

  const handleDeleteCategory = async (id: number) => {
    try {
      // apiRequest throws on non-OK responses, so if we get here, the request succeeded
      await apiRequest("DELETE", `/api/finance/categories/${id}`);
      await loadData();
      toast({ title: t("common.success"), description: t("messages.categoryDeleted") });
    } catch (error: any) {
      toast({
        title: t("common.error"),
        description: error?.message || t("messages.failedDeleteCategory"),
        variant: "destructive",
      });
    }
  };

  const handleCreateSubCategory = async () => {
    try {
      // apiRequest throws on non-OK responses, so if we get here, the request succeeded
      await apiRequest("POST", "/api/finance/sub-categories", subCategoryForm);
      await loadData();
      setSubCategoryForm({ categoryId: categories[0]?.id || 0, name: "" });
      setSubCategoryDialogOpen(false);
      toast({ title: t("common.success"), description: t("messages.subCategoryCreated") });
    } catch (error: any) {
      toast({
        title: t("common.error"),
        description: error?.message || t("messages.failedCreateSubCategory"),
        variant: "destructive",
      });
    }
  };

  const handleDeleteSubCategory = async (id: number) => {
    try {
      // apiRequest throws on non-OK responses, so if we get here, the request succeeded
      await apiRequest("DELETE", `/api/finance/sub-categories/${id}`);
      await loadData();
      toast({ title: t("common.success"), description: t("messages.subCategoryDeleted") });
    } catch (error: any) {
      toast({
        title: t("common.error"),
        description: error?.message || t("messages.failedDeleteSubCategory"),
        variant: "destructive",
      });
    }
  };

  const handleCreateTransaction = async () => {
    try {
      const amount = transactionType === 'expense' 
        ? -Math.abs(transactionForm.amount)
        : Math.abs(transactionForm.amount);
      
      // apiRequest throws on non-OK responses, so if we get here, the request succeeded
      await apiRequest("POST", "/api/finance/transactions", {
        ...transactionForm,
        amount,
        tags: transactionType === 'income' ? transactionForm.tags : [],
      });
      await loadData();
      setTransactionForm({
        accountId: accounts[0]?.id || 0,
        amount: 0,
        description: "",
        categoryId: null,
        subCategoryId: null,
        tags: [],
        date: new Date().toISOString().split('T')[0],
      });
      setTransactionDialogOpen(false);
      toast({ title: t("common.success"), description: t("messages.transactionCreated") });
    } catch (error: any) {
      toast({
        title: t("common.error"),
        description: error?.message || t("messages.failedCreateTransaction"),
        variant: "destructive",
      });
    }
  };

  const handleUpdateTransaction = async () => {
    if (!editingTransaction) return;
    try {
      // Adjust amount based on transaction type (expense = negative, income = positive)
      const amount = transactionType === 'expense' 
        ? -Math.abs(transactionForm.amount)
        : Math.abs(transactionForm.amount);
      
      // apiRequest throws on non-OK responses, so if we get here, the request succeeded
      await apiRequest("PUT", `/api/finance/transactions/${editingTransaction.id}`, {
        ...transactionForm,
        amount,
        tags: transactionType === 'income' ? transactionForm.tags : [],
      });
      await loadData();
      setEditingTransaction(null);
      setTransactionType('expense'); // Reset transaction type after update
      setTransactionForm({
        accountId: 0,
        amount: 0,
        description: "",
        categoryId: null,
        subCategoryId: null,
        tags: [],
        date: new Date().toISOString().split('T')[0],
      });
      setTransactionDialogOpen(false);
      toast({ title: t("common.success"), description: t("messages.transactionUpdated") });
    } catch (error: any) {
      toast({
        title: t("common.error"),
        description: error?.message || t("messages.failedUpdateTransaction"),
        variant: "destructive",
      });
    }
  };

  const handleDeleteTransaction = async (id: number) => {
    try {
      // apiRequest throws on non-OK responses, so if we get here, the request succeeded
      await apiRequest("DELETE", `/api/finance/transactions/${id}`);
      await loadData();
      toast({ title: t("common.success"), description: t("messages.transactionDeleted") });
    } catch (error: any) {
      toast({
        title: t("common.error"),
        description: error?.message || t("messages.failedDeleteTransaction"),
        variant: "destructive",
      });
    }
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    
    if (deleteTarget.type === 'account') {
      handleDeleteAccount(deleteTarget.id);
    } else if (deleteTarget.type === 'category') {
      handleDeleteCategory(deleteTarget.id);
    } else if (deleteTarget.type === 'subcategory') {
      handleDeleteSubCategory(deleteTarget.id);
    } else if (deleteTarget.type === 'transaction') {
      handleDeleteTransaction(deleteTarget.id);
    }
    
    setDeleteDialogOpen(false);
    setDeleteTarget(null);
  };

  // Filtered and processed data
  const incomeCategories = useMemo(() => {
    return categories.filter(cat => cat.type === 'income');
  }, [categories]);

  const expenseCategories = useMemo(() => {
    return categories.filter(cat => cat.type === 'expense');
  }, [categories]);

  // Collect all unique tags from income transactions
  const allIncomeTags = useMemo(() => {
    const tagSet = new Set<string>();
    transactions
      .filter(t => t.amount > 0 && t.tags)
      .forEach(t => {
        t.tags.forEach(tag => tagSet.add(tag));
      });
    return Array.from(tagSet).sort();
  }, [transactions]);

  const displayedCategories = useMemo(() => {
    if (categoryViewType === 'income') return incomeCategories;
    if (categoryViewType === 'expense') return expenseCategories;
    return categories;
  }, [categoryViewType, incomeCategories, expenseCategories, categories]);

  const expenseTransactions = useMemo(() => {
    return transactions.filter(t => t.amount < 0);
  }, [transactions]);

  const incomeTransactions = useMemo(() => {
    return transactions.filter(t => t.amount > 0);
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    let filtered = [...transactions];

    // Apply search
    if (searchQuery) {
      filtered = filtered.filter(t => 
        t.description.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Apply account filter
    if (filterAccountId) {
      filtered = filtered.filter(t => t.accountId === filterAccountId);
    }

    // Apply category filter
    if (filterCategoryId) {
      filtered = filtered.filter(t => t.categoryId === filterCategoryId);
    }

    // Apply date range filter
    if (dateRange !== 'all') {
      const now = new Date();
      now.setHours(0, 0, 0, 0); // Reset to start of day for accurate comparison
      const cutoffDate = new Date(now);
      
      if (dateRange === 'week') {
        cutoffDate.setDate(now.getDate() - 7);
      } else if (dateRange === 'month') {
        cutoffDate.setDate(now.getDate() - 30); // Use 30 days for consistency with chart
      } else if (dateRange === 'year') {
        cutoffDate.setFullYear(now.getFullYear() - 1); // Subtracts 1 year, preserving month/day
      }
      
      cutoffDate.setHours(0, 0, 0, 0); // Reset to start of day
      
      filtered = filtered.filter(t => {
        try {
          const transDate = new Date(t.date);
          transDate.setHours(0, 0, 0, 0); // Normalize to start of day
          return !isNaN(transDate.getTime()) && transDate >= cutoffDate;
        } catch {
          return false; // Exclude transactions with invalid dates
        }
      });
    }

    return filtered.sort((a, b) => {
      try {
        const dateA = new Date(a.date).getTime();
        const dateB = new Date(b.date).getTime();
        if (isNaN(dateA) || isNaN(dateB)) return 0;
        return dateB - dateA;
      } catch {
        return 0;
      }
    });
  }, [transactions, searchQuery, filterAccountId, filterCategoryId, dateRange]);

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

  const categoryIncomeData = useMemo(() => {
    const categoryMap = new Map<number, number>();
    incomeTransactions.forEach(trans => {
      if (trans.categoryId) {
        const current = categoryMap.get(trans.categoryId) || 0;
        categoryMap.set(trans.categoryId, current + trans.amount);
      }
    });
    
    return Array.from(categoryMap.entries()).map(([categoryId, amount]) => {
      const category = categories.find(c => c.id === categoryId);
      return {
        name: category?.name || "Uncategorized",
        value: amount,
      };
    }).sort((a, b) => b.value - a.value);
  }, [incomeTransactions, categories]);

  const spendingOverTimeData = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0); // Reset to start of day for accurate comparison
    
    // Filter transactions based on chart date range
    let filteredExpenses = [...expenseTransactions];
    
    if (chartDateRange !== 'all') {
      const cutoffDate = new Date(now);
      
      if (chartDateRange === 'week') {
        cutoffDate.setDate(now.getDate() - 7);
      } else if (chartDateRange === 'month') {
        cutoffDate.setDate(now.getDate() - 30); // Use 30 days for consistency
      } else if (chartDateRange === 'year') {
        cutoffDate.setFullYear(now.getFullYear() - 1); // Subtracts 1 year, preserving month/day
      }
      
      cutoffDate.setHours(0, 0, 0, 0); // Reset to start of day
      
      filteredExpenses = filteredExpenses.filter(t => {
        try {
          const transDate = new Date(t.date);
          transDate.setHours(0, 0, 0, 0); // Normalize to start of day
          return !isNaN(transDate.getTime()) && transDate >= cutoffDate;
        } catch {
          return false;
        }
      });
    }
    
    const dateMap = new Map<string, number>();
    filteredExpenses.forEach(trans => {
      try {
        // Handle both ISO format (with time) and date-only format
        const date = trans.date.includes('T') ? trans.date.split('T')[0] : trans.date.split(' ')[0];
        const current = dateMap.get(date) || 0;
        dateMap.set(date, current + Math.abs(trans.amount));
      } catch (error) {
        console.error("Error processing transaction date:", error, trans);
      }
    });
    
    const sorted = Array.from(dateMap.entries())
      .map(([date, amount]) => ({ date, amount }))
      .sort((a, b) => a.date.localeCompare(b.date));
    
    return sorted;
  }, [expenseTransactions, chartDateRange]);

  const incomeExpenseComparisonData = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    
    // Filter transactions based on chart date range
    let filteredExpenses = [...expenseTransactions];
    let filteredIncome = [...incomeTransactions];
    
    if (chartDateRange !== 'all') {
      const cutoffDate = new Date(now);
      
      if (chartDateRange === 'week') {
        cutoffDate.setDate(now.getDate() - 7);
      } else if (chartDateRange === 'month') {
        cutoffDate.setDate(now.getDate() - 30);
      } else if (chartDateRange === 'year') {
        cutoffDate.setFullYear(now.getFullYear() - 1);
      }
      
      cutoffDate.setHours(0, 0, 0, 0);
      
      filteredExpenses = filteredExpenses.filter(t => {
        try {
          const transDate = new Date(t.date);
          transDate.setHours(0, 0, 0, 0);
          return !isNaN(transDate.getTime()) && transDate >= cutoffDate;
        } catch {
          return false;
        }
      });

      filteredIncome = filteredIncome.filter(t => {
        try {
          const transDate = new Date(t.date);
          transDate.setHours(0, 0, 0, 0);
          return !isNaN(transDate.getTime()) && transDate >= cutoffDate;
        } catch {
          return false;
        }
      });
    }
    
    const dateMap = new Map<string, { income: number; expenses: number }>();
    
    // Process expenses
    filteredExpenses.forEach(trans => {
      try {
        const date = trans.date.includes('T') ? trans.date.split('T')[0] : trans.date.split(' ')[0];
        const current = dateMap.get(date) || { income: 0, expenses: 0 };
        dateMap.set(date, { ...current, expenses: current.expenses + Math.abs(trans.amount) });
      } catch (error) {
        console.error("Error processing expense date:", error, trans);
      }
    });

    // Process income
    filteredIncome.forEach(trans => {
      try {
        const date = trans.date.includes('T') ? trans.date.split('T')[0] : trans.date.split(' ')[0];
        const current = dateMap.get(date) || { income: 0, expenses: 0 };
        dateMap.set(date, { ...current, income: current.income + trans.amount });
      } catch (error) {
        console.error("Error processing income date:", error, trans);
      }
    });
    
    const sorted = Array.from(dateMap.entries())
      .map(([date, values]) => ({ date, ...values }))
      .sort((a, b) => a.date.localeCompare(b.date));
    
    return sorted;
  }, [expenseTransactions, incomeTransactions, chartDateRange]);

  const totalBalance = useMemo(() => {
    return accounts.reduce((sum, acc) => sum + acc.balance, 0);
  }, [accounts]);

  const totalExpenses = useMemo(() => {
    return expenseTransactions.reduce((sum, trans) => sum + Math.abs(trans.amount), 0);
  }, [expenseTransactions]);

  const totalIncome = useMemo(() => {
    return incomeTransactions.reduce((sum, trans) => sum + trans.amount, 0);
  }, [incomeTransactions]);

  const netSavings = totalIncome - totalExpenses;

  const getCategorySubCategories = (categoryId: number) => {
    return subCategories.filter(s => s.categoryId === categoryId);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(amount);
  };

  const resetFilters = () => {
    setSearchQuery("");
    setFilterAccountId(null);
    setFilterCategoryId(null);
    setDateRange('month');
  };

  const getChartDescription = () => {
    switch (chartDateRange) {
      case 'week':
        return 'Expense trends over the last 7 days';
      case 'month':
        return 'Expense trends over the last 30 days';
      case 'year':
        return 'Expense trends over the last 12 months';
      case 'all':
        return 'Expense trends over all time';
      default:
        return 'Expense trends over the last 30 days';
    }
  };

  const handleExportJSON = async () => {
    try {
      const res = await apiRequest("GET", "/api/finance/export");
      if (!res.ok) throw new Error("Export failed");
      const data = await res.json();
      
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `budget-export-${new Date().toISOString().split("T")[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      toast({ 
        title: "Export Complete", 
        description: "Budget data exported successfully to JSON" 
      });
    } catch (error: any) {
      toast({
        title: "Export Failed",
        description: error?.message || "Failed to export budget data",
        variant: "destructive",
      });
    }
  };

  const handleExportCSV = async () => {
    try {
      const res = await apiRequest("GET", "/api/finance/export");
      if (!res.ok) throw new Error("Export failed");
      const data = await res.json();
      
      // Export transactions as CSV
      if (data.transactions && data.transactions.length > 0) {
        const headers = ["Date", "Account", "Amount", "Description", "Category", "SubCategory", "Type"];
        const rows = [headers.join(",")];
        
        data.transactions.forEach((trans: Transaction) => {
          const account = data.accounts?.find((a: Account) => a.id === trans.accountId);
          const category = trans.categoryId ? data.categories?.find((c: Category) => c.id === trans.categoryId) : null;
          const subCategory = trans.subCategoryId ? data.subCategories?.find((s: SubCategory) => s.id === trans.subCategoryId) : null;
          const type = trans.amount >= 0 ? "Income" : "Expense";
          
          const row = [
            trans.date,
            account?.name || "",
            Math.abs(trans.amount).toFixed(2),
            `"${(trans.description || "").replace(/"/g, '""')}"`,
            category?.name || "",
            subCategory?.name || "",
            type,
          ];
          rows.push(row.join(","));
        });
        
        const csvContent = rows.join("\n");
        const blob = new Blob([csvContent], { type: "text/csv" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `budget-transactions-${new Date().toISOString().split("T")[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        toast({ 
          title: "Export Complete", 
          description: `Exported ${data.transactions.length} transactions to CSV` 
        });
      } else {
        toast({
          title: "No Data",
          description: "No transactions to export",
          variant: "destructive",
        });
      }
    } catch (error: any) {
      toast({
        title: "Export Failed",
        description: error?.message || "Failed to export budget data",
        variant: "destructive",
      });
    }
  };

  const handleImportJSON = async (file: File) => {
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      
      if (!data.accounts && !data.categories && !data.transactions) {
        throw new Error("Invalid JSON format. Expected budget data.");
      }
      
      const res = await apiRequest("POST", "/api/finance/import", {
        accounts: data.accounts || [],
        categories: data.categories || [],
        subCategories: data.subCategories || [],
        transactions: data.transactions || [],
        recurringTransactions: data.recurringTransactions || [],
        merge: importMerge,
      });
      
      if (!res.ok) throw new Error("Import failed");
      const result = await res.json();
      
      await loadData();
      toast({
        title: "Import Complete",
        description: `Imported ${result.imported.accounts} accounts, ${result.imported.categories} categories, ${result.imported.transactions} transactions`,
      });
    } catch (error: any) {
      toast({
        title: "Import Failed",
        description: error?.message || "Failed to import budget data",
        variant: "destructive",
      });
    }
  };

  const handleImportCSV = async (file: File) => {
    try {
      const text = await file.text();
      const lines = text.split("\n").filter(line => line.trim());
      if (lines.length < 2) {
        throw new Error("CSV file must have headers and at least one data row");
      }
      
      const headers = parseCSVLine(lines[0]).map(h => h.trim().toLowerCase());
      const dateIdx = headers.findIndex(h => h.includes("date"));
      const accountIdx = headers.findIndex(h => h.includes("account"));
      const amountIdx = headers.findIndex(h => h.includes("amount"));
      const descIdx = headers.findIndex(h => h.includes("description") || h.includes("desc"));
      const categoryIdx = headers.findIndex(h => h.includes("category") && !h.includes("sub"));
      const subCategoryIdx = headers.findIndex(h => h.includes("subcategory") || h.includes("sub-category"));
      const typeIdx = headers.findIndex(h => h.includes("type"));
      
      if (dateIdx === -1 || amountIdx === -1 || descIdx === -1) {
        throw new Error("CSV must contain Date, Amount, and Description columns");
      }
      
      // Get existing accounts and categories for matching
      const [accountsRes, categoriesRes, subCategoriesRes] = await Promise.all([
        apiRequest("GET", "/api/finance/accounts"),
        apiRequest("GET", "/api/finance/categories"),
        apiRequest("GET", "/api/finance/sub-categories"),
      ]);
      
      const existingAccounts: Account[] = await accountsRes.json();
      const existingCategories: Category[] = await categoriesRes.json();
      const existingSubCategories: SubCategory[] = await subCategoriesRes.json();
      
      if (existingAccounts.length === 0) {
        throw new Error("Please create at least one account before importing transactions");
      }
      
      let successCount = 0;
      let errorCount = 0;
      
      for (let i = 1; i < lines.length; i++) {
        try {
          const values = parseCSVLine(lines[i]);
          if (values.length === 0) continue;
          
          const date = values[dateIdx]?.trim();
          const accountName = values[accountIdx]?.trim() || "";
          const amountStr = values[amountIdx]?.trim();
          const description = values[descIdx]?.replace(/^"|"$/g, "").replace(/""/g, '"') || "";
          const categoryName = values[categoryIdx]?.trim();
          const subCategoryName = values[subCategoryIdx]?.trim();
          const type = values[typeIdx]?.trim().toLowerCase() || "expense";
          
          if (!date || !amountStr || !description) {
            errorCount++;
            continue;
          }
          
          const amount = parseFloat(amountStr);
          if (isNaN(amount) || amount <= 0) {
            errorCount++;
            continue;
          }
          
          // Find account by name, or use first account
          const account = accountName 
            ? existingAccounts.find(a => a.name.toLowerCase() === accountName.toLowerCase())
            : existingAccounts[0];
          
          if (!account) {
            errorCount++;
            continue;
          }
          
          // Find or create category
          let categoryId: number | null = null;
          let subCategoryId: number | null = null;
          
          if (categoryName) {
            let category = existingCategories.find(c => c.name.toLowerCase() === categoryName.toLowerCase());
            
            if (!category && importMerge) {
              // Create category if merge mode
              try {
                const res = await apiRequest("POST", "/api/finance/categories", {
                  name: categoryName,
                  type: type === "income" ? "income" : "expense",
                });
                category = await res.json();
                existingCategories.push(category);
              } catch (err) {
                console.error("Failed to create category:", err);
              }
            }
            
            if (category) {
              categoryId = category.id;
              
              // Find or create subcategory
              if (subCategoryName) {
                let subCategory = existingSubCategories.find(
                  s => s.name.toLowerCase() === subCategoryName.toLowerCase() && s.categoryId === category.id
                );
                
                if (!subCategory && importMerge && categoryId) {
                  try {
                    const res = await apiRequest("POST", "/api/finance/sub-categories", {
                      categoryId,
                      name: subCategoryName,
                    });
                    subCategory = await res.json();
                    existingSubCategories.push(subCategory);
                  } catch (err) {
                    console.error("Failed to create subcategory:", err);
                  }
                }
                
                if (subCategory) {
                  subCategoryId = subCategory.id;
                }
              }
            }
          }
          
          const finalAmount = type === "income" ? Math.abs(amount) : -Math.abs(amount);
          
          await apiRequest("POST", "/api/finance/transactions", {
            accountId: account.id,
            amount: finalAmount,
            description,
            categoryId,
            subCategoryId,
            date,
          });
          
          successCount++;
        } catch (err) {
          console.error(`Failed to import transaction on line ${i + 1}:`, err);
          errorCount++;
        }
      }
      
      await loadData();
      toast({
        title: "Import Complete",
        description: `Imported ${successCount} transaction(s)${errorCount > 0 ? `, ${errorCount} failed` : ''}`,
        variant: errorCount > 0 ? "default" : "default",
      });
    } catch (error: any) {
      toast({
        title: "Import Failed",
        description: error?.message || "Failed to import CSV file",
        variant: "destructive",
      });
    }
  };

  const parseCSVLine = (line: string): string[] => {
    const result: string[] = [];
    let current = "";
    let inQuotes = false;
    
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === "," && !inQuotes) {
        result.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
    result.push(current.trim());
    return result;
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    if (importFormat === "json") {
      await handleImportJSON(file);
    } else {
      await handleImportCSV(file);
    }
    
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    setExportImportDialogOpen(false);
  };

  // Show loading state only if user is authenticated and data is loading
  if (isLoading && user) {
    return (
      <div className="container mx-auto p-4 sm:p-6 space-y-6">
        <div className="flex items-center gap-3">
          <Skeleton className="h-8 w-8 rounded" />
          <Skeleton className="h-8 w-48" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-4 w-24" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-32" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  // Show message if user is not authenticated
  if (!user) {
    return (
      <div className="container mx-auto p-4 sm:p-6">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Wallet className="h-12 w-12 text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold mb-2">{t("messages.authRequired")}</h2>
            <p className="text-muted-foreground text-center">
              {t("messages.authRequired.description")}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 sm:p-6 space-y-4 sm:space-y-6 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/")}
            className="h-9 w-9"
            title="Back to landing page"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="p-2 rounded-lg bg-primary/10">
            <Wallet className="h-6 w-6 sm:h-7 sm:w-7 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold">{t("budget.title")}</h1>
            <p className="text-sm text-muted-foreground hidden sm:block">{t("budget.description")}</p>
          </div>
        </div>
        <Dialog open={exportImportDialogOpen} onOpenChange={setExportImportDialogOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm">
              <Download className="h-4 w-4 mr-2" />
              Export/Import
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Export / Import Budget Data</DialogTitle>
              <DialogDescription>
                Export your budget data or import from a backup file
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-6 py-4">
              {/* Export Section */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold">Export</h3>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={handleExportJSON}
                    className="flex-1"
                  >
                    <FileJson className="h-4 w-4 mr-2" />
                    Export JSON
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleExportCSV}
                    className="flex-1"
                  >
                    <FileSpreadsheet className="h-4 w-4 mr-2" />
                    Export CSV
                  </Button>
                </div>
              </div>

              <Separator />

              {/* Import Section */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold">Import</h3>
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <Button
                      variant={importFormat === "json" ? "default" : "outline"}
                      onClick={() => setImportFormat("json")}
                      className="flex-1"
                    >
                      <FileJson className="h-4 w-4 mr-2" />
                      JSON
                    </Button>
                    <Button
                      variant={importFormat === "csv" ? "default" : "outline"}
                      onClick={() => setImportFormat("csv")}
                      className="flex-1"
                    >
                      <FileSpreadsheet className="h-4 w-4 mr-2" />
                      CSV
                    </Button>
                  </div>
                  <div className="flex items-center justify-between space-x-2 p-3 rounded-lg border">
                    <div className="space-y-0.5">
                      <Label htmlFor="import-merge" className="text-sm font-medium cursor-pointer">
                        Merge with existing data
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        {importMerge ? "New data will be added to existing" : "Existing data will be replaced"}
                      </p>
                    </div>
                    <Switch
                      id="import-merge"
                      checked={importMerge}
                      onCheckedChange={setImportMerge}
                    />
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full"
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    Choose File
                  </Button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={importFormat === "json" ? ".json" : ".csv"}
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Summary Cards - Responsive Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card className="border-l-4 border-l-blue-500">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t("budget.totalBalance")}</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totalBalance)}</div>
            <p className="text-xs text-muted-foreground mt-1">{accounts.length} {accounts.length === 1 ? t("budget.account") : t("budget.accounts").toLowerCase()}</p>
          </CardContent>
        </Card>
        
        <Card className="border-l-4 border-l-green-500">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t("budget.totalIncome")}</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{formatCurrency(totalIncome)}</div>
            <p className="text-xs text-muted-foreground mt-1">{incomeTransactions.length} {t("budget.transactions").toLowerCase()}</p>
          </CardContent>
        </Card>
        
        <Card className="border-l-4 border-l-red-500">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t("budget.totalExpenses")}</CardTitle>
            <TrendingDown className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{formatCurrency(totalExpenses)}</div>
            <p className="text-xs text-muted-foreground mt-1">{expenseTransactions.length} {t("budget.transactions").toLowerCase()}</p>
          </CardContent>
        </Card>
        
        <Card className={`border-l-4 ${netSavings >= 0 ? 'border-l-green-500' : 'border-l-orange-500'}`}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t("budget.netSavings")}</CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${netSavings >= 0 ? 'text-green-600' : 'text-orange-600'}`}>
              {formatCurrency(netSavings)}
            </div>
            <p className={`text-xs mt-1 ${netSavings >= 0 ? 'text-green-600' : 'text-orange-600'}`}>
              {netSavings >= 0 ? t("budget.netSavings.positive") : t("budget.netSavings.negative")}
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="transactions" className="space-y-4">
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4">
          <TabsTrigger value="transactions" className="text-xs sm:text-sm">
            <Calendar className="h-4 w-4 sm:mr-2" />
            <span className="hidden sm:inline">Transactions</span>
          </TabsTrigger>
          <TabsTrigger value="accounts" className="text-xs sm:text-sm">
            <Wallet className="h-4 w-4 sm:mr-2" />
            <span className="hidden sm:inline">Accounts</span>
          </TabsTrigger>
          <TabsTrigger value="categories" className="text-xs sm:text-sm">
            <Filter className="h-4 w-4 sm:mr-2" />
            <span className="hidden sm:inline">Categories</span>
          </TabsTrigger>
          <TabsTrigger value="charts" className="text-xs sm:text-sm">
            <PieChart className="h-4 w-4 sm:mr-2" />
            <span className="hidden sm:inline">Charts</span>
          </TabsTrigger>
        </TabsList>

        {/* Transactions Tab */}
        <TabsContent value="transactions" className="space-y-4">
          <Card>
            <CardHeader className="pb-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <CardTitle>Transactions</CardTitle>
                  <CardDescription>Track income and expenses</CardDescription>
                </div>
                <div className="flex gap-2">
                  <Dialog 
                    open={transactionDialogOpen} 
                    onOpenChange={(open) => {
                      setTransactionDialogOpen(open);
                      if (!open) {
                        // Reset state when dialog closes
                        setEditingTransaction(null);
                        setTransactionType('expense');
                        setTransactionForm({
                          accountId: 0,
                          amount: 0,
                          description: "",
                          categoryId: null,
                          subCategoryId: null,
                          tags: [],
                          date: new Date().toISOString().split('T')[0],
                        });
                      }
                    }}
                  >
                    <DialogTrigger asChild>
                      <Button 
                        size="sm"
                        onClick={() => {
                          setEditingTransaction(null);
                          setTransactionType('expense');
                          setTransactionForm({
                            accountId: accounts[0]?.id || 0,
                            amount: 0,
                            description: "",
                            categoryId: null,
                            subCategoryId: null,
                            tags: [],
                            date: new Date().toISOString().split('T')[0],
                          });
                        }}
                        className="w-full sm:w-auto"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        <span className="hidden sm:inline">{t("budget.addTransaction")}</span>
                        <span className="sm:hidden">{t("budget.add")}</span>
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
                      <DialogHeader>
                        <DialogTitle>{editingTransaction ? t("budget.editTransaction") : t("budget.createTransaction")}</DialogTitle>
                        <DialogDescription>
                          {editingTransaction ? t("budget.updateTransactionDetails") : t("budget.recordNewTransaction")}
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4 py-4">
                        {/* Transaction Type Toggle */}
                        {!editingTransaction && (
                          <div className="space-y-2">
                            <Label>Transaction Type</Label>
                            <div className="grid grid-cols-2 gap-2">
                              <Button
                                type="button"
                                variant={transactionType === 'expense' ? 'default' : 'outline'}
                                onClick={() => {
                                  setTransactionType('expense');
                                  // Clear category if it's an income category
                                  if (transactionForm.categoryId) {
                                    const currentCategory = categories.find(c => c.id === transactionForm.categoryId);
                                    if (currentCategory?.type === 'income') {
                                      setTransactionForm({ ...transactionForm, categoryId: null, subCategoryId: null });
                                    }
                                  }
                                }}
                                className="flex items-center gap-2"
                              >
                                <ArrowDownRight className="h-4 w-4 text-red-600" />
                                Expense
                              </Button>
                              <Button
                                type="button"
                                variant={transactionType === 'income' ? 'default' : 'outline'}
                                onClick={() => {
                                  setTransactionType('income');
                                  setTransactionForm({ ...transactionForm, categoryId: null, subCategoryId: null });
                                }}
                                className="flex items-center gap-2"
                              >
                                <ArrowUpRight className="h-4 w-4 text-green-600" />
                                Income
                              </Button>
                            </div>
                          </div>
                        )}

                        <div className="space-y-2">
                          <Label htmlFor="transaction-account">Account *</Label>
                          <Select
                            value={transactionForm.accountId > 0 ? transactionForm.accountId.toString() : "none"}
                            onValueChange={(value) => setTransactionForm({ ...transactionForm, accountId: value === "none" ? 0 : parseInt(value) })}
                            disabled={accounts.length === 0}
                          >
                            <SelectTrigger id="transaction-account">
                              <SelectValue placeholder={t("budget.selectAccount")} />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">{t("budget.none")}</SelectItem>
                              {accounts.map((account) => (
                                <SelectItem key={account.id} value={account.id.toString()}>
                                  {account.name} ({formatCurrency(account.balance)})
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          {accounts.length === 0 && (
                            <p className="text-xs text-muted-foreground">{t("budget.createAccountFirst")}</p>
                          )}
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="transaction-amount">Amount *</Label>
                          <div className="relative">
                            <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                              id="transaction-amount"
                              type="number"
                              step="0.01"
                              min="0"
                              value={transactionForm.amount}
                              onChange={(e) => setTransactionForm({ ...transactionForm, amount: Math.abs(parseFloat(e.target.value) || 0) })}
                              placeholder={t("budget.amountPlaceholder")}
                              className="pl-9"
                            />
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {transactionType === 'expense' ? 'This will be recorded as an expense (negative)' : 'This will be recorded as income (positive)'}
                          </p>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="transaction-description">Description *</Label>
                          <Input
                            id="transaction-description"
                            value={transactionForm.description}
                            onChange={(e) => setTransactionForm({ ...transactionForm, description: e.target.value })}
                            placeholder={t("budget.descriptionPlaceholder")}
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="transaction-category">Category</Label>
                          <Select
                            value={transactionForm.categoryId?.toString() || "none"}
                            onValueChange={(value) => {
                              setTransactionForm({ 
                                ...transactionForm, 
                                categoryId: value === "none" ? null : parseInt(value),
                                subCategoryId: null 
                              });
                            }}
                          >
                            <SelectTrigger id="transaction-category">
                              <SelectValue placeholder={t("budget.selectCategoryOptional")} />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">{t("budget.none")}</SelectItem>
                              {(transactionType === 'income' ? incomeCategories : expenseCategories).map((category) => (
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
                              value={transactionForm.subCategoryId?.toString() || "none"}
                              onValueChange={(value) => setTransactionForm({ 
                                ...transactionForm, 
                                subCategoryId: value === "none" ? null : parseInt(value) 
                              })}
                            >
                              <SelectTrigger id="transaction-subcategory">
                                <SelectValue placeholder={t("budget.selectSubCategoryOptional")} />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="none">{t("budget.none")}</SelectItem>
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
                          <Label htmlFor="transaction-date">Date *</Label>
                          <Input
                            id="transaction-date"
                            type="date"
                            value={transactionForm.date}
                            onChange={(e) => setTransactionForm({ ...transactionForm, date: e.target.value })}
                          />
                        </div>

                        {/* Tags - Only for income transactions */}
                        {transactionType === 'income' && (
                          <div className="space-y-2">
                            <Label htmlFor="transaction-tags">Tags</Label>
                            <div className="flex flex-wrap gap-2 mb-2">
                              {transactionForm.tags.map((tag) => (
                                <Badge
                                  key={tag}
                                  variant="secondary"
                                  className="cursor-pointer hover:bg-destructive/20 hover:border-destructive/50 hover:text-destructive transition-colors"
                                  onClick={() => {
                                    setTransactionForm({
                                      ...transactionForm,
                                      tags: transactionForm.tags.filter(t => t !== tag),
                                    });
                                  }}
                                >
                                  {tag}
                                  <X className="ml-1 h-3 w-3" />
                                </Badge>
                              ))}
                            </div>
                            <div className="flex gap-2">
                              <Input
                                id="transaction-tags"
                                placeholder="Type tag and press Enter, or select from existing"
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    const input = e.currentTarget;
                                    const tag = input.value.trim();
                                    if (tag && !transactionForm.tags.includes(tag)) {
                                      setTransactionForm({
                                        ...transactionForm,
                                        tags: [...transactionForm.tags, tag],
                                      });
                                      input.value = '';
                                    }
                                  }
                                }}
                              />
                              {allIncomeTags.filter(t => !transactionForm.tags.includes(t)).length > 0 && (
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="outline" size="sm">
                                      <Plus className="h-4 w-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="start" className="max-h-48 overflow-y-auto">
                                    {allIncomeTags
                                      .filter(t => !transactionForm.tags.includes(t))
                                      .map(tag => (
                                        <DropdownMenuItem
                                          key={tag}
                                          onClick={() => {
                                            setTransactionForm({
                                              ...transactionForm,
                                              tags: [...transactionForm.tags, tag],
                                            });
                                          }}
                                        >
                                          {tag}
                                        </DropdownMenuItem>
                                      ))}
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              )}
                            </div>
                          </div>
                        )}

                        <Button
                          onClick={editingTransaction ? handleUpdateTransaction : handleCreateTransaction}
                          className="w-full"
                          disabled={!transactionForm.description || !transactionForm.accountId || transactionForm.amount <= 0}
                        >
                          {editingTransaction ? t("budget.updateTransaction") + " " + t("budget.transactions") : t("budget.createTransaction")}
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {/* Filters */}
              <div className="space-y-3 mb-4">
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder={t("budget.searchTransactions")}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                  <Select value={filterAccountId?.toString() || "all"} onValueChange={(v) => setFilterAccountId(v === "all" ? null : parseInt(v))}>
                    <SelectTrigger className="w-full sm:w-[180px]">
                      <SelectValue placeholder={t("budget.allAccounts")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t("budget.filter.allAccounts")}</SelectItem>
                      {accounts.map((acc) => (
                        <SelectItem key={acc.id} value={acc.id.toString()}>{acc.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={filterCategoryId?.toString() || "all"} onValueChange={(v) => setFilterCategoryId(v === "all" ? null : parseInt(v))}>
                    <SelectTrigger className="w-full sm:w-[180px]">
                      <SelectValue placeholder={t("budget.filter.allCategories")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t("budget.filter.allCategories")}</SelectItem>
                      {categories.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id.toString()}>{cat.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={dateRange} onValueChange={(v: 'week' | 'month' | 'year' | 'all') => setDateRange(v)}>
                    <SelectTrigger className="w-full sm:w-[140px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="week">{t("budget.filter.lastWeek")}</SelectItem>
                      <SelectItem value="month">{t("budget.filter.lastMonth")}</SelectItem>
                      <SelectItem value="year">{t("budget.filter.lastYear")}</SelectItem>
                      <SelectItem value="all">{t("budget.filter.allTime")}</SelectItem>
                    </SelectContent>
                  </Select>
                  {(searchQuery || filterAccountId || filterCategoryId || dateRange !== 'month') && (
                    <Button variant="outline" size="sm" onClick={resetFilters} className="w-full sm:w-auto">
                      <X className="h-4 w-4 mr-2" />
                      Clear
                    </Button>
                  )}
                </div>
              </div>

              {/* Transactions List/Table */}
              {filteredTransactions.length === 0 ? (
                <div className="text-center py-12 space-y-2">
                  <Wallet className="h-12 w-12 mx-auto text-muted-foreground/50" />
                  <p className="text-muted-foreground">
                    {transactions.length === 0 
                      ? t("budget.noTransactionsYet") 
                      : "No transactions match your filters."}
                  </p>
                </div>
              ) : isMobile ? (
                // Mobile Card View
                <div className="space-y-3">
                  {filteredTransactions.map((transaction) => {
                    const account = accounts.find(a => a.id === transaction.accountId);
                    const category = categories.find(c => c.id === transaction.categoryId);
                    const subCategory = subCategories.find(s => s.id === transaction.subCategoryId);
                    const isIncome = transaction.amount > 0;
                    
                    return (
                      <Card key={transaction.id} className="overflow-hidden">
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-2">
                                {isIncome ? (
                                  <ArrowUpRight className="h-4 w-4 text-green-600 flex-shrink-0" />
                                ) : (
                                  <ArrowDownRight className="h-4 w-4 text-red-600 flex-shrink-0" />
                                )}
                                <p className="font-semibold truncate">{transaction.description}</p>
                              </div>
                              <div className="space-y-1 text-sm text-muted-foreground">
                                <p>{account?.name || "Unknown Account"}</p>
                                <p>{new Date(transaction.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                                {category && (
                                  <div className="flex gap-1 flex-wrap">
                                    <Badge variant="outline" className="text-xs">{category.name}</Badge>
                                    {subCategory && <Badge variant="secondary" className="text-xs">{subCategory.name}</Badge>}
                                  </div>
                                )}
                                {isIncome && transaction.tags && transaction.tags.length > 0 && (
                                  <div className="flex gap-1 flex-wrap mt-1">
                                    {transaction.tags.map((tag) => (
                                      <Badge key={tag} variant="secondary" className="text-xs">
                                        {tag}
                                      </Badge>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="flex flex-col items-end gap-2">
                              <p className={`text-lg font-bold ${isIncome ? 'text-green-600' : 'text-red-600'}`}>
                                {isIncome ? '+' : '-'}{formatCurrency(Math.abs(transaction.amount))}
                              </p>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="sm">
                                    <MoreVertical className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem
                                    onClick={() => {
                                      // Determine transaction type based on amount BEFORE opening dialog
                                      const isIncome = transaction.amount > 0;
                                      setTransactionType(isIncome ? 'income' : 'expense');
                                      setTransactionForm({
                                        accountId: transaction.accountId,
                                        amount: Math.abs(transaction.amount),
                                        description: transaction.description,
                                        categoryId: transaction.categoryId,
                                        subCategoryId: transaction.subCategoryId,
                                        tags: transaction.tags || [],
                                        date: transaction.date.split('T')[0],
                                      });
                                      setEditingTransaction(transaction);
                                      setTransactionDialogOpen(true);
                                    }}
                                  >
                                    <Edit className="h-4 w-4 mr-2" />
                                    Edit
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => {
                                      setDeleteTarget({ type: 'transaction', id: transaction.id, name: transaction.description });
                                      setDeleteDialogOpen(true);
                                    }}
                                    className="text-red-600"
                                  >
                                    <Trash2 className="h-4 w-4 mr-2" />
                                    Delete
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              ) : (
                // Desktop Table View
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Account</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredTransactions.map((transaction) => {
                        const account = accounts.find(a => a.id === transaction.accountId);
                        const category = categories.find(c => c.id === transaction.categoryId);
                        const subCategory = subCategories.find(s => s.id === transaction.subCategoryId);
                        const isIncome = transaction.amount > 0;
                        
                        return (
                          <TableRow key={transaction.id}>
                            <TableCell className="font-medium">
                              {new Date(transaction.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                            </TableCell>
                            <TableCell>{account?.name || "Unknown"}</TableCell>
                            <TableCell>{transaction.description}</TableCell>
                            <TableCell>
                              <div className="space-y-1">
                                {category ? (
                                  <div className="flex gap-1">
                                    <Badge variant="outline">{category.name}</Badge>
                                    {subCategory && <Badge variant="secondary">{subCategory.name}</Badge>}
                                  </div>
                                ) : (
                                  <span className="text-muted-foreground text-sm">Uncategorized</span>
                                )}
                                {isIncome && transaction.tags && transaction.tags.length > 0 && (
                                  <div className="flex gap-1 flex-wrap">
                                    {transaction.tags.map((tag) => (
                                      <Badge key={tag} variant="secondary" className="text-xs">
                                        {tag}
                                      </Badge>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </TableCell>
                            <TableCell className={`text-right font-semibold ${isIncome ? 'text-green-600' : 'text-red-600'}`}>
                              <div className="flex items-center justify-end gap-1">
                                {isIncome ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                                {formatCurrency(Math.abs(transaction.amount))}
                              </div>
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-1">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    // Determine transaction type based on amount BEFORE opening dialog
                                    const isIncome = transaction.amount > 0;
                                    setTransactionType(isIncome ? 'income' : 'expense');
                                    setTransactionForm({
                                      accountId: transaction.accountId,
                                      amount: Math.abs(transaction.amount),
                                      description: transaction.description,
                                      categoryId: transaction.categoryId,
                                      subCategoryId: transaction.subCategoryId,
                                      tags: transaction.tags || [],
                                      date: transaction.date.split('T')[0],
                                    });
                                    setEditingTransaction(transaction);
                                    setTransactionDialogOpen(true);
                                  }}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    setDeleteTarget({ type: 'transaction', id: transaction.id, name: transaction.description });
                                    setDeleteDialogOpen(true);
                                  }}
                                >
                                  <Trash2 className="h-4 w-4 text-red-600" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
              
              {filteredTransactions.length > 0 && (
                <div className="mt-4 text-sm text-muted-foreground text-center">
                  Showing {filteredTransactions.length} of {transactions.length} transactions
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Accounts Tab */}
        <TabsContent value="accounts" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <CardTitle>Accounts</CardTitle>
                  <CardDescription>Manage your financial accounts and balances</CardDescription>
                </div>
                <Dialog open={accountDialogOpen} onOpenChange={setAccountDialogOpen}>
                  <DialogTrigger asChild>
                    <Button 
                      size="sm"
                      onClick={() => {
                        setEditingAccount(null);
                        setAccountForm({ name: "", balance: 0 });
                      }}
                      className="w-full sm:w-auto"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Account
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>{editingAccount ? t("budget.editAccount") : t("budget.createAccount")}</DialogTitle>
                      <DialogDescription>
                        {editingAccount ? t("budget.updateAccountInfo") : t("budget.addNewAccountDescription")}
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label htmlFor="account-name">Account Name *</Label>
                        <Input
                          id="account-name"
                          value={accountForm.name}
                          onChange={(e) => setAccountForm({ ...accountForm, name: e.target.value })}
                          placeholder={t("budget.accountNamePlaceholder")}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="account-balance">
                          {editingAccount ? "Current Balance" : "Initial Balance"} *
                        </Label>
                        <div className="relative">
                          <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            id="account-balance"
                            type="number"
                            step="0.01"
                            value={accountForm.balance}
                            onChange={(e) => setAccountForm({ ...accountForm, balance: parseFloat(e.target.value) || 0 })}
                            placeholder="0.00"
                            className="pl-9"
                          />
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {editingAccount ? t("budget.updateBalanceDescription") : t("budget.startingBalanceDescription")}
                        </p>
                      </div>
                      <Button
                        onClick={editingAccount ? handleUpdateAccount : handleCreateAccount}
                        className="w-full"
                        disabled={!accountForm.name.trim()}
                      >
                        {editingAccount ? t("common.update") + " " + t("budget.account") : t("budget.createAccount")}
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              {accounts.length === 0 ? (
                <div className="text-center py-12 space-y-3">
                  <Wallet className="h-12 w-12 mx-auto text-muted-foreground/50" />
                  <div>
                    <p className="font-medium mb-1">No accounts yet</p>
                    <p className="text-sm text-muted-foreground">{t("budget.createFirstAccount")}</p>
                  </div>
                </div>
              ) : isMobile ? (
                // Mobile Card View
                <div className="space-y-3">
                  {accounts.map((account) => {
                    const accountTransactions = transactions.filter(t => t.accountId === account.id);
                    const accountBalance = account.balance;
                    
                    return (
                      <Card key={account.id} className="overflow-hidden">
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1">
                              <p className="font-semibold text-lg mb-1">{account.name}</p>
                              <p className="text-2xl font-bold mb-2" style={{ color: accountBalance >= 0 ? 'rgb(22 163 74)' : 'rgb(220 38 38)' }}>
                                {formatCurrency(accountBalance)}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {accountTransactions.length} {accountTransactions.length === 1 ? 'transaction' : 'transactions'}
                              </p>
                            </div>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  onClick={() => {
                                    setEditingAccount(account);
                                    setAccountForm({ name: account.name, balance: account.balance });
                                    setAccountDialogOpen(true);
                                  }}
                                >
                                  <Edit className="h-4 w-4 mr-2" />
                                  Edit
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => {
                                    setDeleteTarget({ type: 'account', id: account.id, name: account.name });
                                    setDeleteDialogOpen(true);
                                  }}
                                  className="text-red-600"
                                >
                                  <Trash2 className="h-4 w-4 mr-2" />
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              ) : (
                // Desktop Table View
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Balance</TableHead>
                        <TableHead>Transactions</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {accounts.map((account) => {
                        const accountTransactions = transactions.filter(t => t.accountId === account.id);
                        return (
                          <TableRow key={account.id}>
                            <TableCell className="font-medium">{account.name}</TableCell>
                            <TableCell>
                              <span className={`font-semibold ${account.balance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                {formatCurrency(account.balance)}
                              </span>
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline">{accountTransactions.length}</Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-1">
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
                                  onClick={() => {
                                    setDeleteTarget({ type: 'account', id: account.id, name: account.name });
                                    setDeleteDialogOpen(true);
                                  }}
                                >
                                  <Trash2 className="h-4 w-4 text-red-600" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Categories Tab */}
        <TabsContent value="categories" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Categories Card */}
            <Card>
              <CardHeader>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <CardTitle>Categories</CardTitle>
                    <CardDescription>Organize your income and expenses</CardDescription>
                  </div>
                  <Tabs value={categoryViewType} onValueChange={(v) => setCategoryViewType(v as 'all' | 'income' | 'expense')} className="w-full sm:w-auto">
                    <TabsList className="grid w-full sm:w-auto grid-cols-3">
                      <TabsTrigger value="all">All</TabsTrigger>
                      <TabsTrigger value="expense">Expense</TabsTrigger>
                      <TabsTrigger value="income">Income</TabsTrigger>
                    </TabsList>
                  </Tabs>
                  <Dialog open={categoryDialogOpen} onOpenChange={setCategoryDialogOpen}>
                    <DialogTrigger asChild>
                      <Button size="sm" onClick={() => setCategoryForm({ name: "", type: 'expense' })} className="w-full sm:w-auto">
                        <Plus className="h-4 w-4 mr-2" />
                        Add Category
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>{t("budget.createCategory")}</DialogTitle>
                        <DialogDescription>Add a new category for income or expenses</DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4 py-4">
                        <div className="space-y-2">
                          <Label htmlFor="category-type">Category Type *</Label>
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              variant={categoryForm.type === 'expense' ? 'default' : 'outline'}
                              className="flex-1"
                              onClick={() => setCategoryForm({ ...categoryForm, type: 'expense' })}
                            >
                              <ArrowDownRight className="h-4 w-4 mr-2" />
                              Expense
                            </Button>
                            <Button
                              type="button"
                              variant={categoryForm.type === 'income' ? 'default' : 'outline'}
                              className="flex-1"
                              onClick={() => setCategoryForm({ ...categoryForm, type: 'income' })}
                            >
                              <ArrowUpRight className="h-4 w-4 mr-2" />
                              Income
                            </Button>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="category-name">Category Name *</Label>
                          <Input
                            id="category-name"
                            value={categoryForm.name}
                            onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                            placeholder={t("budget.categoryNamePlaceholder")}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && categoryForm.name.trim()) {
                                handleCreateCategory();
                              }
                            }}
                          />
                          <p className="text-xs text-muted-foreground">{t("budget.pressEnterToCreate")}</p>
                        </div>
                        <Button onClick={handleCreateCategory} className="w-full" disabled={!categoryForm.name.trim()}>
                          {t("budget.createCategory")}
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                {displayedCategories.length === 0 ? (
                  <div className="text-center py-8 space-y-2">
                    <Filter className="h-10 w-10 mx-auto text-muted-foreground/50" />
                    <p className="text-sm text-muted-foreground">
                      {categoryViewType === 'all' ? 'No categories yet' : `No ${categoryViewType} categories yet`}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {displayedCategories.map((category) => {
                      const categorySubs = getCategorySubCategories(category.id);
                      const categoryTransactions = transactions.filter(t => t.categoryId === category.id);
                      const categoryTotal = categoryTransactions.reduce((sum, t) => sum + Math.abs(t.amount), 0);
                      const isExpanded = expandedCategory === category.id;
                      
                      return (
                        <div key={category.id} className="border rounded-lg">
                          <div 
                            className="flex items-center justify-between p-3 cursor-pointer hover:bg-muted/50 transition-colors"
                            onClick={() => setExpandedCategory(isExpanded ? null : category.id)}
                          >
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <p className="font-medium">{category.name}</p>
                                <Badge variant={category.type === 'income' ? 'default' : 'secondary'} className="text-xs">
                                  {category.type === 'income' ? 'Income' : 'Expense'}
                                </Badge>
                                <Badge variant="secondary" className="text-xs">
                                  {categorySubs.length} sub{categorySubs.length !== 1 ? 's' : ''}
                                </Badge>
                                {categoryTotal > 0 && (
                                  <Badge variant="outline" className="text-xs">
                                    {formatCurrency(categoryTotal)}
                                  </Badge>
                                )}
                              </div>
                              <p className="text-xs text-muted-foreground mt-1">
                                {categoryTransactions.length} {categoryTransactions.length === 1 ? 'transaction' : 'transactions'}
                              </p>
                            </div>
                            <div className="flex items-center gap-1">
                              {categorySubs.length > 0 && (
                                <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                                  {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                                </Button>
                              )}
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                                  <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                                    <MoreVertical className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem
                                    onClick={() => {
                                      setSubCategoryForm({ categoryId: category.id, name: "" });
                                      setSubCategoryDialogOpen(true);
                                    }}
                                  >
                                    <Plus className="h-4 w-4 mr-2" />
                                    Add Sub-Category
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => {
                                      setDeleteTarget({ type: 'category', id: category.id, name: category.name });
                                      setDeleteDialogOpen(true);
                                    }}
                                    className="text-red-600"
                                  >
                                    <Trash2 className="h-4 w-4 mr-2" />
                                    Delete
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </div>
                          
                          {isExpanded && categorySubs.length > 0 && (
                            <div className="border-t bg-muted/30 p-2 space-y-1">
                              {categorySubs.map((sub) => {
                                const subTransactions = transactions.filter(t => t.subCategoryId === sub.id);
                                const subTotal = subTransactions.reduce((sum, t) => sum + Math.abs(t.amount), 0);
                                
                                return (
                                  <div key={sub.id} className="flex items-center justify-between p-2 bg-background rounded text-sm">
                                    <div className="flex items-center gap-2">
                                      <ChevronRight className="h-3 w-3 text-muted-foreground" />
                                      <span>{sub.name}</span>
                                      {subTotal > 0 && (
                                        <Badge variant="outline" className="text-xs">{formatCurrency(subTotal)}</Badge>
                                      )}
                                    </div>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-6 w-6 p-0 text-red-600"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setDeleteTarget({ type: 'subcategory', id: sub.id, name: sub.name });
                                        setDeleteDialogOpen(true);
                                      }}
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </Button>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Sub-Categories Card */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Sub-Categories</CardTitle>
                    <CardDescription>Further organize expenses</CardDescription>
                  </div>
                  <Dialog open={subCategoryDialogOpen} onOpenChange={setSubCategoryDialogOpen}>
                    <DialogTrigger asChild>
                      <Button 
                        size="sm" 
                        onClick={() => {
                          setSubCategoryForm({ categoryId: categories[0]?.id || 0, name: "" });
                        }}
                        disabled={categories.length === 0}
                        className="w-full sm:w-auto"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add Sub-Category
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>{t("budget.createSubCategory")}</DialogTitle>
                        <DialogDescription>Add a sub-category under a category</DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4 py-4">
                        <div className="space-y-2">
                          <Label htmlFor="subcategory-category">Parent Category *</Label>
                          <Select
                            value={subCategoryForm.categoryId.toString()}
                            onValueChange={(value) => setSubCategoryForm({ ...subCategoryForm, categoryId: parseInt(value) })}
                          >
                            <SelectTrigger id="subcategory-category">
                              <SelectValue placeholder={t("budget.selectCategory")} />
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
                          <Label htmlFor="subcategory-name">Sub-Category Name *</Label>
                          <Input
                            id="subcategory-name"
                            value={subCategoryForm.name}
                            onChange={(e) => setSubCategoryForm({ ...subCategoryForm, name: e.target.value })}
                            placeholder={t("budget.subCategoryNamePlaceholder")}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && subCategoryForm.name.trim() && subCategoryForm.categoryId) {
                                handleCreateSubCategory();
                              }
                            }}
                          />
                          <p className="text-xs text-muted-foreground">Press Enter to create quickly</p>
                        </div>
                        <Button 
                          onClick={handleCreateSubCategory} 
                          className="w-full" 
                          disabled={!subCategoryForm.name.trim() || !subCategoryForm.categoryId}
                        >
                          {t("budget.createSubCategory")}
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                {subCategories.length === 0 ? (
                  <div className="text-center py-8 space-y-2">
                    <Filter className="h-10 w-10 mx-auto text-muted-foreground/50" />
                    <p className="text-sm text-muted-foreground">No sub-categories yet</p>
                    {categories.length === 0 && (
                      <p className="text-xs text-muted-foreground">{t("budget.createCategoryFirst")}</p>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {subCategories.map((subCategory) => {
                      const category = categories.find(c => c.id === subCategory.categoryId);
                      const subTransactions = transactions.filter(t => t.subCategoryId === subCategory.id);
                      const subTotal = subTransactions.reduce((sum, t) => sum + Math.abs(t.amount), 0);
                      
                      return (
                        <div key={subCategory.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors">
                          <div className="flex-1 min-w-0">
                            <p className="font-medium">{subCategory.name}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge variant="outline" className="text-xs">{category?.name || 'Unknown'}</Badge>
                              {subTotal > 0 && (
                                <span className="text-xs text-muted-foreground">{formatCurrency(subTotal)}</span>
                              )}
                              <span className="text-xs text-muted-foreground">
                                {subTransactions.length} {subTransactions.length === 1 ? 'transaction' : 'transactions'}
                              </span>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 text-red-600"
                            onClick={() => {
                              setDeleteTarget({ type: 'subcategory', id: subCategory.id, name: subCategory.name });
                              setDeleteDialogOpen(true);
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Charts Tab */}
        <TabsContent value="charts" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Expense Pie Chart */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PieChart className="h-5 w-5" />
                  Expenses by Category
                </CardTitle>
                <CardDescription>Breakdown of expenses by category</CardDescription>
              </CardHeader>
              <CardContent>
                {categorySpendingData.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-[300px] text-center space-y-3">
                    <PieChart className="h-12 w-12 text-muted-foreground/50" />
                    <div>
                      <p className="font-medium mb-1">No spending data</p>
                      <p className="text-sm text-muted-foreground">
                        Add expense transactions with categories to see spending breakdown
                      </p>
                    </div>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                    <RechartsPieChart>
                      <Pie
                        data={categorySpendingData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => 
                          isMobile ? `${(percent * 100).toFixed(0)}%` : `${name}: ${(percent * 100).toFixed(0)}%`
                        }
                        outerRadius={isMobile ? 60 : 80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {categorySpendingData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        formatter={(value: number) => formatCurrency(value)}
                        contentStyle={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))' }}
                      />
                      {!isMobile && <Legend />}
                    </RechartsPieChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            {/* Income Pie Chart */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PieChart className="h-5 w-5" />
                  Income by Category
                </CardTitle>
                <CardDescription>Breakdown of income by category</CardDescription>
              </CardHeader>
              <CardContent>
                {categoryIncomeData.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-[300px] text-center space-y-3">
                    <PieChart className="h-12 w-12 text-muted-foreground/50" />
                    <div>
                      <p className="font-medium mb-1">No income data</p>
                      <p className="text-sm text-muted-foreground">
                        Add income transactions with categories to see income breakdown
                      </p>
                    </div>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                    <RechartsPieChart>
                      <Pie
                        data={categoryIncomeData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => 
                          isMobile ? `${(percent * 100).toFixed(0)}%` : `${name}: ${(percent * 100).toFixed(0)}%`
                        }
                        outerRadius={isMobile ? 60 : 80}
                        fill="#00C49F"
                        dataKey="value"
                      >
                        {categoryIncomeData.map((entry, index) => (
                          <Cell key={`income-cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        formatter={(value: number) => formatCurrency(value)}
                        contentStyle={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))' }}
                      />
                      {!isMobile && <Legend />}
                    </RechartsPieChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            {/* Expense Over Time Line Chart */}
            <Card>
              <CardHeader>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <LineChart className="h-5 w-5" />
                      Expenses Over Time
                    </CardTitle>
                    <CardDescription>{getChartDescription()}</CardDescription>
                  </div>
                  <Select value={chartDateRange} onValueChange={(v: 'week' | 'month' | 'year' | 'all') => setChartDateRange(v)}>
                    <SelectTrigger className="w-full sm:w-[140px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="week">{t("budget.filter.lastWeek")}</SelectItem>
                      <SelectItem value="month">{t("budget.filter.lastMonth")}</SelectItem>
                      <SelectItem value="year">{t("budget.filter.lastYear")}</SelectItem>
                      <SelectItem value="all">{t("budget.filter.allTime")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardContent>
                {spendingOverTimeData.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-[300px] text-center space-y-3">
                    <LineChart className="h-12 w-12 text-muted-foreground/50" />
                    <div>
                      <p className="font-medium mb-1">No expense data</p>
                      <p className="text-sm text-muted-foreground">
                        Add expense transactions to see spending trends
                      </p>
                    </div>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                    <RechartsLineChart data={spendingOverTimeData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--muted))" />
                      <XAxis 
                        dataKey="date" 
                        tick={{ fontSize: 12 }}
                        tickFormatter={(date) => {
                          const d = new Date(date);
                          return isMobile 
                            ? `${d.getMonth() + 1}/${d.getDate()}`
                            : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                        }}
                      />
                      <YAxis 
                        tick={{ fontSize: 12 }}
                        tickFormatter={(value) => `$${value}`}
                        width={isMobile ? 40 : 60}
                      />
                      <Tooltip 
                        formatter={(value: number) => formatCurrency(value)}
                        labelFormatter={(date) => new Date(date).toLocaleDateString('en-US', { 
                          weekday: 'short',
                          month: 'short', 
                          day: 'numeric',
                          year: 'numeric'
                        })}
                        contentStyle={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))' }}
                      />
                      {!isMobile && <Legend />}
                      <Line 
                        type="monotone" 
                        dataKey="amount" 
                        stroke="hsl(var(--destructive))" 
                        strokeWidth={2} 
                        name="Expenses"
                        dot={{ r: 3 }}
                        activeDot={{ r: 5 }}
                      />
                    </RechartsLineChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            {/* Income vs Expenses Comparison Chart */}
            <Card>
              <CardHeader>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <LineChart className="h-5 w-5" />
                      Income vs Expenses
                    </CardTitle>
                    <CardDescription>Compare income and expenses over time</CardDescription>
                  </div>
                  <Select value={chartDateRange} onValueChange={(v: 'week' | 'month' | 'year' | 'all') => setChartDateRange(v)}>
                    <SelectTrigger className="w-full sm:w-[140px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="week">{t("budget.filter.lastWeek")}</SelectItem>
                      <SelectItem value="month">{t("budget.filter.lastMonth")}</SelectItem>
                      <SelectItem value="year">{t("budget.filter.lastYear")}</SelectItem>
                      <SelectItem value="all">{t("budget.filter.allTime")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardContent>
                {incomeExpenseComparisonData.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-[300px] text-center space-y-3">
                    <LineChart className="h-12 w-12 text-muted-foreground/50" />
                    <div>
                      <p className="font-medium mb-1">No transaction data</p>
                      <p className="text-sm text-muted-foreground">
                        Add income and expense transactions to see comparison trends
                      </p>
                    </div>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                    <RechartsLineChart data={incomeExpenseComparisonData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--muted))" />
                      <XAxis 
                        dataKey="date" 
                        tick={{ fontSize: 12 }}
                        tickFormatter={(date) => {
                          const d = new Date(date);
                          return isMobile 
                            ? `${d.getMonth() + 1}/${d.getDate()}`
                            : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                        }}
                      />
                      <YAxis 
                        tick={{ fontSize: 12 }}
                        tickFormatter={(value) => `$${value}`}
                        width={isMobile ? 40 : 60}
                      />
                      <Tooltip 
                        formatter={(value: number, name: string) => {
                          return [formatCurrency(value), name === 'income' ? 'Income' : 'Expenses'];
                        }}
                        labelFormatter={(date) => new Date(date).toLocaleDateString('en-US', { 
                          weekday: 'short',
                          month: 'short', 
                          day: 'numeric',
                          year: 'numeric'
                        })}
                        contentStyle={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))' }}
                      />
                      {!isMobile && <Legend />}
                      <Line 
                        type="monotone" 
                        dataKey="income" 
                        stroke="hsl(142, 71%, 45%)" 
                        strokeWidth={2} 
                        name="Income"
                        dot={{ r: 3 }}
                        activeDot={{ r: 5 }}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="expenses" 
                        stroke="hsl(var(--destructive))" 
                        strokeWidth={2} 
                        name="Expenses"
                        dot={{ r: 3 }}
                        activeDot={{ r: 5 }}
                      />
                    </RechartsLineChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("budget.deleteConfirmTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.type === 'account' && t("budget.deleteAccountConfirm")}
              {deleteTarget?.type === 'category' && t("budget.deleteCategoryConfirm")}
              {deleteTarget?.type === 'subcategory' && t("budget.deleteSubCategoryConfirm")}
              {deleteTarget?.type === 'transaction' && t("budget.deleteTransactionConfirm")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-red-600 hover:bg-red-700">
              {t("common.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}