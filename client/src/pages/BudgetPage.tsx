import { useState, useEffect, useMemo, lazy, Suspense } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { usePreferences } from "@/contexts/PreferencesContext";
import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Wallet, Calendar, Filter, PieChart, ArrowLeft } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Account, Category, SubCategory, Transaction } from "@shared/schema";
import { NotebookBudgetLayout } from "./components/NotebookBudgetLayout";
import { BudgetSummaryCards } from "@/components/budget/BudgetSummaryCards";
import { DeleteConfirmDialog } from "@/components/budget/DeleteConfirmDialog";
import type { DeleteTarget } from "@/components/budget/DeleteConfirmDialog";
import { TransactionsTab } from "@/components/budget/TransactionsTab";
import { AccountsTab } from "@/components/budget/AccountsTab";
import { CategoriesTab } from "@/components/budget/CategoriesTab";
const ChartsTab = lazy(() =>
  import("@/components/budget/ChartsTab").then((m) => ({ default: m.ChartsTab }))
);

import { useDocumentTitle } from "@/hooks/useDocumentTitle";

export default function BudgetPage() {
  useDocumentTitle("Budget");
  const { user } = useAuth();
  const { toast } = useToast();
  const { t, uiStyle } = usePreferences();

  // Notebook theme layout
  if (uiStyle === "notebook") {
    return <NotebookBudgetLayout />;
  }

  const isMobile = useIsMobile();
  const [, navigate] = useLocation();

  // Data state
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [subCategories, setSubCategories] = useState<SubCategory[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Dialog state
  const [accountDialogOpen, setAccountDialogOpen] = useState(false);
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [subCategoryDialogOpen, setSubCategoryDialogOpen] = useState(false);
  const [transactionDialogOpen, setTransactionDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);

  // Edit state
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [transactionType, setTransactionType] = useState<"expense" | "income">("expense");
  const [expandedCategory, setExpandedCategory] = useState<number | null>(null);

  // Filter and search state
  const [searchQuery, setSearchQuery] = useState("");
  const [filterAccountId, setFilterAccountId] = useState<number | null>(null);
  const [filterCategoryId, setFilterCategoryId] = useState<number | null>(null);
  const [dateRange, setDateRange] = useState<"week" | "month" | "year" | "all">("month");
  const [chartDateRange, setChartDateRange] = useState<"week" | "month" | "year" | "all">("month");

  // Form state
  const [accountForm, setAccountForm] = useState({ name: "", balance: 0 });
  const [categoryForm, setCategoryForm] = useState({ name: "", type: "expense" as "income" | "expense" });
  const [subCategoryForm, setSubCategoryForm] = useState({ categoryId: 0, name: "" });
  const [categoryViewType, setCategoryViewType] = useState<"all" | "income" | "expense">("all");
  const [transactionForm, setTransactionForm] = useState({
    accountId: 0,
    amount: 0,
    description: "",
    categoryId: null as number | null,
    subCategoryId: null as number | null,
    tags: [] as string[],
    date: new Date().toISOString().split("T")[0],
  });

  useEffect(() => {
    if (user) {
      loadData();
    } else {
      setIsLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // Sync transactionType with editingTransaction when editing starts
  useEffect(() => {
    if (editingTransaction) {
      const isIncome = editingTransaction.amount > 0;
      setTransactionType(isIncome ? "income" : "expense");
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
      setAccounts(await accountsRes.json());
      setCategories(await categoriesRes.json());
      setSubCategories(await subCategoriesRes.json());
      setTransactions(await transactionsRes.json());
    } catch (error: any) {
      console.error("Failed to load budget data:", error);
      setAccounts([]);
      setCategories([]);
      setSubCategories([]);
      setTransactions([]);
      const errorMessage = error?.message || "Failed to load data";
      const isAuthError =
        errorMessage.includes("401") ||
        errorMessage.includes("Not authenticated") ||
        errorMessage.includes("403");
      if (isAuthError) {
        toast({
          title: t("messages.authenticationError"),
          description: t("messages.authRequired.description"),
          variant: "destructive",
        });
      } else {
        toast({ title: t("common.error"), description: errorMessage, variant: "destructive" });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateAccount = async () => {
    try {
      const res = await apiRequest("POST", "/api/finance/accounts", accountForm);
      const account = await res.json();
      setAccounts([...accounts, account]);
      setAccountForm({ name: "", balance: 0 });
      setAccountDialogOpen(false);
      toast({ title: t("common.success"), description: t("messages.accountCreated") });
      await loadData();
    } catch (error: any) {
      toast({ title: t("common.error"), description: error?.message || t("messages.failedCreateAccount"), variant: "destructive" });
    }
  };

  const handleUpdateAccount = async () => {
    if (!editingAccount) return;
    try {
      await apiRequest("PUT", `/api/finance/accounts/${editingAccount.id}`, accountForm);
      await loadData();
      setEditingAccount(null);
      setAccountForm({ name: "", balance: 0 });
      setAccountDialogOpen(false);
      toast({ title: t("common.success"), description: t("messages.accountUpdated") });
    } catch (error: any) {
      toast({ title: t("common.error"), description: error?.message || t("messages.failedUpdateAccount"), variant: "destructive" });
    }
  };

  const handleDeleteAccount = async (id: number) => {
    try {
      await apiRequest("DELETE", `/api/finance/accounts/${id}`);
      await loadData();
      toast({ title: t("common.success"), description: t("messages.accountDeleted") });
    } catch (error: any) {
      toast({ title: t("common.error"), description: error?.message || t("messages.failedDeleteAccount"), variant: "destructive" });
    }
  };

  const handleCreateCategory = async () => {
    try {
      await apiRequest("POST", "/api/finance/categories", { name: categoryForm.name, type: categoryForm.type });
      await loadData();
      setCategoryForm({ name: "", type: "expense" });
      setCategoryDialogOpen(false);
      toast({ title: t("common.success"), description: t("messages.categoryCreated") });
    } catch (error: any) {
      toast({ title: t("common.error"), description: error?.message || t("messages.failedCreateCategory"), variant: "destructive" });
    }
  };

  const handleDeleteCategory = async (id: number) => {
    try {
      await apiRequest("DELETE", `/api/finance/categories/${id}`);
      await loadData();
      toast({ title: t("common.success"), description: t("messages.categoryDeleted") });
    } catch (error: any) {
      toast({ title: t("common.error"), description: error?.message || t("messages.failedDeleteCategory"), variant: "destructive" });
    }
  };

  const handleCreateSubCategory = async () => {
    try {
      await apiRequest("POST", "/api/finance/sub-categories", subCategoryForm);
      await loadData();
      setSubCategoryForm({ categoryId: categories[0]?.id || 0, name: "" });
      setSubCategoryDialogOpen(false);
      toast({ title: t("common.success"), description: t("messages.subCategoryCreated") });
    } catch (error: any) {
      toast({ title: t("common.error"), description: error?.message || t("messages.failedCreateSubCategory"), variant: "destructive" });
    }
  };

  const handleDeleteSubCategory = async (id: number) => {
    try {
      await apiRequest("DELETE", `/api/finance/sub-categories/${id}`);
      await loadData();
      toast({ title: t("common.success"), description: t("messages.subCategoryDeleted") });
    } catch (error: any) {
      toast({ title: t("common.error"), description: error?.message || t("messages.failedDeleteSubCategory"), variant: "destructive" });
    }
  };

  const handleCreateTransaction = async () => {
    try {
      const amount =
        transactionType === "expense" ? -Math.abs(transactionForm.amount) : Math.abs(transactionForm.amount);
      await apiRequest("POST", "/api/finance/transactions", {
        ...transactionForm,
        amount,
        tags: transactionType === "income" ? transactionForm.tags : [],
      });
      await loadData();
      setTransactionForm({
        accountId: accounts[0]?.id || 0,
        amount: 0,
        description: "",
        categoryId: null,
        subCategoryId: null,
        tags: [],
        date: new Date().toISOString().split("T")[0],
      });
      setTransactionDialogOpen(false);
      toast({ title: t("common.success"), description: t("messages.transactionCreated") });
    } catch (error: any) {
      toast({ title: t("common.error"), description: error?.message || t("messages.failedCreateTransaction"), variant: "destructive" });
    }
  };

  const handleUpdateTransaction = async () => {
    if (!editingTransaction) return;
    try {
      const amount =
        transactionType === "expense" ? -Math.abs(transactionForm.amount) : Math.abs(transactionForm.amount);
      await apiRequest("PUT", `/api/finance/transactions/${editingTransaction.id}`, {
        ...transactionForm,
        amount,
        tags: transactionType === "income" ? transactionForm.tags : [],
      });
      await loadData();
      setEditingTransaction(null);
      setTransactionType("expense");
      setTransactionForm({
        accountId: 0,
        amount: 0,
        description: "",
        categoryId: null,
        subCategoryId: null,
        tags: [],
        date: new Date().toISOString().split("T")[0],
      });
      setTransactionDialogOpen(false);
      toast({ title: t("common.success"), description: t("messages.transactionUpdated") });
    } catch (error: any) {
      toast({ title: t("common.error"), description: error?.message || t("messages.failedUpdateTransaction"), variant: "destructive" });
    }
  };

  const handleDeleteTransaction = async (id: number) => {
    try {
      await apiRequest("DELETE", `/api/finance/transactions/${id}`);
      await loadData();
      toast({ title: t("common.success"), description: t("messages.transactionDeleted") });
    } catch (error: any) {
      toast({ title: t("common.error"), description: error?.message || t("messages.failedDeleteTransaction"), variant: "destructive" });
    }
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    if (deleteTarget.type === "account") handleDeleteAccount(deleteTarget.id);
    else if (deleteTarget.type === "category") handleDeleteCategory(deleteTarget.id);
    else if (deleteTarget.type === "subcategory") handleDeleteSubCategory(deleteTarget.id);
    else if (deleteTarget.type === "transaction") handleDeleteTransaction(deleteTarget.id);
    setDeleteDialogOpen(false);
    setDeleteTarget(null);
  };

  // Derived data
  const incomeCategories = useMemo(() => categories.filter((cat) => cat.type === "income"), [categories]);
  const expenseCategories = useMemo(() => categories.filter((cat) => cat.type === "expense"), [categories]);

  const allIncomeTags = useMemo(() => {
    const tagSet = new Set<string>();
    transactions
      .filter((t) => t.amount > 0 && t.tags)
      .forEach((t) => t.tags.forEach((tag) => tagSet.add(tag)));
    return Array.from(tagSet).sort();
  }, [transactions]);

  const displayedCategories = useMemo(() => {
    if (categoryViewType === "income") return incomeCategories;
    if (categoryViewType === "expense") return expenseCategories;
    return categories;
  }, [categoryViewType, incomeCategories, expenseCategories, categories]);

  const expenseTransactions = useMemo(() => transactions.filter((t) => t.amount < 0), [transactions]);
  const incomeTransactions = useMemo(() => transactions.filter((t) => t.amount > 0), [transactions]);

  const filteredTransactions = useMemo(() => {
    let filtered = [...transactions];
    if (searchQuery) {
      filtered = filtered.filter((t) =>
        t.description.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    if (filterAccountId) filtered = filtered.filter((t) => t.accountId === filterAccountId);
    if (filterCategoryId) filtered = filtered.filter((t) => t.categoryId === filterCategoryId);
    if (dateRange !== "all") {
      const now = new Date();
      now.setHours(0, 0, 0, 0);
      const cutoffDate = new Date(now);
      if (dateRange === "week") cutoffDate.setDate(now.getDate() - 7);
      else if (dateRange === "month") cutoffDate.setDate(now.getDate() - 30);
      else if (dateRange === "year") cutoffDate.setFullYear(now.getFullYear() - 1);
      cutoffDate.setHours(0, 0, 0, 0);
      filtered = filtered.filter((t) => {
        try {
          const transDate = new Date(t.date);
          transDate.setHours(0, 0, 0, 0);
          return !isNaN(transDate.getTime()) && transDate >= cutoffDate;
        } catch {
          return false;
        }
      });
    }
    return filtered.sort((a, b) => {
      try {
        return new Date(b.date).getTime() - new Date(a.date).getTime();
      } catch {
        return 0;
      }
    });
  }, [transactions, searchQuery, filterAccountId, filterCategoryId, dateRange]);

  const categorySpendingData = useMemo(() => {
    const categoryMap = new Map<number, number>();
    expenseTransactions.forEach((trans) => {
      if (trans.categoryId) {
        categoryMap.set(trans.categoryId, (categoryMap.get(trans.categoryId) || 0) + Math.abs(trans.amount));
      }
    });
    return Array.from(categoryMap.entries())
      .map(([categoryId, amount]) => ({
        name: categories.find((c) => c.id === categoryId)?.name || "Uncategorized",
        value: amount,
      }))
      .sort((a, b) => b.value - a.value);
  }, [expenseTransactions, categories]);

  const categoryIncomeData = useMemo(() => {
    const categoryMap = new Map<number, number>();
    incomeTransactions.forEach((trans) => {
      if (trans.categoryId) {
        categoryMap.set(trans.categoryId, (categoryMap.get(trans.categoryId) || 0) + trans.amount);
      }
    });
    return Array.from(categoryMap.entries())
      .map(([categoryId, amount]) => ({
        name: categories.find((c) => c.id === categoryId)?.name || "Uncategorized",
        value: amount,
      }))
      .sort((a, b) => b.value - a.value);
  }, [incomeTransactions, categories]);

  const spendingOverTimeData = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    let filteredExpenses = [...expenseTransactions];
    if (chartDateRange !== "all") {
      const cutoffDate = new Date(now);
      if (chartDateRange === "week") cutoffDate.setDate(now.getDate() - 7);
      else if (chartDateRange === "month") cutoffDate.setDate(now.getDate() - 30);
      else if (chartDateRange === "year") cutoffDate.setFullYear(now.getFullYear() - 1);
      cutoffDate.setHours(0, 0, 0, 0);
      filteredExpenses = filteredExpenses.filter((t) => {
        try {
          const transDate = new Date(t.date);
          transDate.setHours(0, 0, 0, 0);
          return !isNaN(transDate.getTime()) && transDate >= cutoffDate;
        } catch {
          return false;
        }
      });
    }
    const dateMap = new Map<string, number>();
    filteredExpenses.forEach((trans) => {
      try {
        const date = trans.date.includes("T") ? trans.date.split("T")[0] : trans.date.split(" ")[0];
        dateMap.set(date, (dateMap.get(date) || 0) + Math.abs(trans.amount));
      } catch (error) {
        console.error("Error processing transaction date:", error, trans);
      }
    });
    return Array.from(dateMap.entries())
      .map(([date, amount]) => ({ date, amount }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [expenseTransactions, chartDateRange]);

  const incomeExpenseComparisonData = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    let filteredExpenses = [...expenseTransactions];
    let filteredIncome = [...incomeTransactions];
    if (chartDateRange !== "all") {
      const cutoffDate = new Date(now);
      if (chartDateRange === "week") cutoffDate.setDate(now.getDate() - 7);
      else if (chartDateRange === "month") cutoffDate.setDate(now.getDate() - 30);
      else if (chartDateRange === "year") cutoffDate.setFullYear(now.getFullYear() - 1);
      cutoffDate.setHours(0, 0, 0, 0);
      const inRange = (t: Transaction) => {
        try {
          const transDate = new Date(t.date);
          transDate.setHours(0, 0, 0, 0);
          return !isNaN(transDate.getTime()) && transDate >= cutoffDate;
        } catch {
          return false;
        }
      };
      filteredExpenses = filteredExpenses.filter(inRange);
      filteredIncome = filteredIncome.filter(inRange);
    }
    const dateMap = new Map<string, { income: number; expenses: number }>();
    filteredExpenses.forEach((trans) => {
      try {
        const date = trans.date.includes("T") ? trans.date.split("T")[0] : trans.date.split(" ")[0];
        const current = dateMap.get(date) || { income: 0, expenses: 0 };
        dateMap.set(date, { ...current, expenses: current.expenses + Math.abs(trans.amount) });
      } catch (error) {
        console.error("Error processing expense date:", error, trans);
      }
    });
    filteredIncome.forEach((trans) => {
      try {
        const date = trans.date.includes("T") ? trans.date.split("T")[0] : trans.date.split(" ")[0];
        const current = dateMap.get(date) || { income: 0, expenses: 0 };
        dateMap.set(date, { ...current, income: current.income + trans.amount });
      } catch (error) {
        console.error("Error processing income date:", error, trans);
      }
    });
    return Array.from(dateMap.entries())
      .map(([date, values]) => ({ date, ...values }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [expenseTransactions, incomeTransactions, chartDateRange]);

  const totalBalance = useMemo(() => accounts.reduce((sum, acc) => sum + acc.balance, 0), [accounts]);
  const totalExpenses = useMemo(
    () => expenseTransactions.reduce((sum, trans) => sum + Math.abs(trans.amount), 0),
    [expenseTransactions]
  );
  const totalIncome = useMemo(
    () => incomeTransactions.reduce((sum, trans) => sum + trans.amount, 0),
    [incomeTransactions]
  );
  const netSavings = totalIncome - totalExpenses;

  const getCategorySubCategories = (categoryId: number) =>
    subCategories.filter((s) => s.categoryId === categoryId);

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 }).format(amount);

  const resetFilters = () => {
    setSearchQuery("");
    setFilterAccountId(null);
    setFilterCategoryId(null);
    setDateRange("month");
  };

  const getChartDescription = () => {
    switch (chartDateRange) {
      case "week": return "Expense trends over the last 7 days";
      case "month": return "Expense trends over the last 30 days";
      case "year": return "Expense trends over the last 12 months";
      case "all": return "Expense trends over all time";
      default: return "Expense trends over the last 30 days";
    }
  };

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
              <div className="p-6">
                <Skeleton className="h-4 w-24 mb-4" />
                <Skeleton className="h-8 w-32" />
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container mx-auto p-4 sm:p-6">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Wallet className="h-12 w-12 text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold mb-2">{t("messages.authRequired")}</h2>
            <p className="text-muted-foreground text-center">{t("messages.authRequired.description")}</p>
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
          <Button variant="ghost" size="icon" onClick={() => navigate("/")} className="h-9 w-9" title="Back to landing page">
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
      </div>

      <BudgetSummaryCards
        totalBalance={totalBalance}
        totalIncome={totalIncome}
        totalExpenses={totalExpenses}
        netSavings={netSavings}
        accountCount={accounts.length}
        incomeTransactionCount={incomeTransactions.length}
        expenseTransactionCount={expenseTransactions.length}
        formatCurrency={formatCurrency}
        t={t}
      />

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

        <TransactionsTab
          accounts={accounts}
          categories={categories}
          subCategories={subCategories}
          transactions={transactions}

          filteredTransactions={filteredTransactions}
          incomeCategories={incomeCategories}
          expenseCategories={expenseCategories}
          allIncomeTags={allIncomeTags}
          transactionDialogOpen={transactionDialogOpen}
          setTransactionDialogOpen={setTransactionDialogOpen}
          editingTransaction={editingTransaction}
          setEditingTransaction={setEditingTransaction}
          transactionType={transactionType}
          setTransactionType={setTransactionType}
          transactionForm={transactionForm}
          setTransactionForm={setTransactionForm}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          filterAccountId={filterAccountId}
          setFilterAccountId={setFilterAccountId}
          filterCategoryId={filterCategoryId}
          setFilterCategoryId={setFilterCategoryId}
          dateRange={dateRange}
          setDateRange={setDateRange}
          setDeleteTarget={setDeleteTarget}
          setDeleteDialogOpen={setDeleteDialogOpen}
          handleCreateTransaction={handleCreateTransaction}
          handleUpdateTransaction={handleUpdateTransaction}
          resetFilters={resetFilters}
          getCategorySubCategories={getCategorySubCategories}
          isMobile={isMobile}
          formatCurrency={formatCurrency}
          t={t}
        />

        <AccountsTab
          accounts={accounts}
          transactions={transactions}
          accountDialogOpen={accountDialogOpen}
          setAccountDialogOpen={setAccountDialogOpen}
          editingAccount={editingAccount}
          setEditingAccount={setEditingAccount}
          accountForm={accountForm}
          setAccountForm={setAccountForm}
          setDeleteTarget={setDeleteTarget}
          setDeleteDialogOpen={setDeleteDialogOpen}
          handleCreateAccount={handleCreateAccount}
          handleUpdateAccount={handleUpdateAccount}
          isMobile={isMobile}
          formatCurrency={formatCurrency}
          t={t}
        />

        <CategoriesTab
          categories={categories}
          subCategories={subCategories}
          transactions={transactions}
          displayedCategories={displayedCategories}
          categoryViewType={categoryViewType}
          setCategoryViewType={setCategoryViewType}
          categoryDialogOpen={categoryDialogOpen}
          setCategoryDialogOpen={setCategoryDialogOpen}
          categoryForm={categoryForm}
          setCategoryForm={setCategoryForm}
          subCategoryDialogOpen={subCategoryDialogOpen}
          setSubCategoryDialogOpen={setSubCategoryDialogOpen}
          subCategoryForm={subCategoryForm}
          setSubCategoryForm={setSubCategoryForm}
          expandedCategory={expandedCategory}
          setExpandedCategory={setExpandedCategory}
          setDeleteTarget={setDeleteTarget}
          setDeleteDialogOpen={setDeleteDialogOpen}
          handleCreateCategory={handleCreateCategory}
          handleCreateSubCategory={handleCreateSubCategory}
          getCategorySubCategories={getCategorySubCategories}
          formatCurrency={formatCurrency}
          t={t}
        />

        <Suspense fallback={null}>
          <ChartsTab
            categorySpendingData={categorySpendingData}
            categoryIncomeData={categoryIncomeData}
            spendingOverTimeData={spendingOverTimeData}
            incomeExpenseComparisonData={incomeExpenseComparisonData}
            chartDateRange={chartDateRange}
            setChartDateRange={setChartDateRange}
            getChartDescription={getChartDescription}
            isMobile={isMobile}
            formatCurrency={formatCurrency}
            t={t}
          />
        </Suspense>
      </Tabs>

      <DeleteConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        deleteTarget={deleteTarget}
        onConfirm={confirmDelete}
        t={t}
      />
    </div>
  );
}
