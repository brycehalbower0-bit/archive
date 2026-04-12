import type { TranslationKey } from "@/lib/i18n";
import { TabsContent } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Wallet,
  Plus,
  Trash2,
  Edit,
  DollarSign,
  Search,
  X,
  MoreVertical,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import type { Account, Category, SubCategory, Transaction } from "@shared/schema";
import type { DeleteTarget } from "./DeleteConfirmDialog";

interface TransactionForm {
  accountId: number;
  amount: number;
  description: string;
  categoryId: number | null;
  subCategoryId: number | null;
  tags: string[];
  date: string;
}

interface TransactionsTabProps {
  accounts: Account[];
  categories: Category[];
  subCategories: SubCategory[];
  transactions: Transaction[];
  filteredTransactions: Transaction[];
  incomeCategories: Category[];
  expenseCategories: Category[];
  allIncomeTags: string[];
  transactionDialogOpen: boolean;
  setTransactionDialogOpen: (open: boolean) => void;
  editingTransaction: Transaction | null;
  setEditingTransaction: (t: Transaction | null) => void;
  transactionType: "expense" | "income";
  setTransactionType: (type: "expense" | "income") => void;
  transactionForm: TransactionForm;
  setTransactionForm: (form: TransactionForm) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  filterAccountId: number | null;
  setFilterAccountId: (id: number | null) => void;
  filterCategoryId: number | null;
  setFilterCategoryId: (id: number | null) => void;
  dateRange: "week" | "month" | "year" | "all";
  setDateRange: (v: "week" | "month" | "year" | "all") => void;
  setDeleteTarget: (target: DeleteTarget | null) => void;
  setDeleteDialogOpen: (open: boolean) => void;
  handleCreateTransaction: () => void;
  handleUpdateTransaction: () => void;
  resetFilters: () => void;
  getCategorySubCategories: (categoryId: number) => SubCategory[];
  isMobile: boolean;
  formatCurrency: (amount: number) => string;
  t: (key: TranslationKey) => string;
}

export function TransactionsTab({
  accounts,
  categories,
  subCategories,
  transactions,
  filteredTransactions,
  incomeCategories,
  expenseCategories,
  allIncomeTags,
  transactionDialogOpen,
  setTransactionDialogOpen,
  editingTransaction,
  setEditingTransaction,
  transactionType,
  setTransactionType,
  transactionForm,
  setTransactionForm,
  searchQuery,
  setSearchQuery,
  filterAccountId,
  setFilterAccountId,
  filterCategoryId,
  setFilterCategoryId,
  dateRange,
  setDateRange,
  setDeleteTarget,
  setDeleteDialogOpen,
  handleCreateTransaction,
  handleUpdateTransaction,
  resetFilters,
  getCategorySubCategories,
  isMobile,
  formatCurrency,
  t,
}: TransactionsTabProps) {
  return (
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
                  }
                }}
              >
                <DialogTrigger asChild>
                  <Button
                    size="sm"
                    onClick={() => {
                      setEditingTransaction(null);
                      setTransactionType("expense");
                      setTransactionForm({
                        accountId: accounts[0]?.id || 0,
                        amount: 0,
                        description: "",
                        categoryId: null,
                        subCategoryId: null,
                        tags: [],
                        date: new Date().toISOString().split("T")[0],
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
                    <DialogTitle>
                      {editingTransaction ? t("budget.editTransaction") : t("budget.createTransaction")}
                    </DialogTitle>
                    <DialogDescription>
                      {editingTransaction
                        ? t("budget.updateTransactionDetails")
                        : t("budget.recordNewTransaction")}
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
                            variant={transactionType === "expense" ? "default" : "outline"}
                            onClick={() => {
                              setTransactionType("expense");
                              if (transactionForm.categoryId) {
                                const currentCategory = categories.find(
                                  (c) => c.id === transactionForm.categoryId
                                );
                                if (currentCategory?.type === "income") {
                                  setTransactionForm({
                                    ...transactionForm,
                                    categoryId: null,
                                    subCategoryId: null,
                                  });
                                }
                              }
                            }}
                            className="flex items-center gap-2"
                          >
                            <ArrowDownRight className="h-4 w-4 text-destructive" />
                            Expense
                          </Button>
                          <Button
                            type="button"
                            variant={transactionType === "income" ? "default" : "outline"}
                            onClick={() => {
                              setTransactionType("income");
                              setTransactionForm({
                                ...transactionForm,
                                categoryId: null,
                                subCategoryId: null,
                              });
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
                        onValueChange={(value) =>
                          setTransactionForm({
                            ...transactionForm,
                            accountId: value === "none" ? 0 : parseInt(value),
                          })
                        }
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
                          onChange={(e) =>
                            setTransactionForm({
                              ...transactionForm,
                              amount: Math.abs(parseFloat(e.target.value) || 0),
                            })
                          }
                          placeholder={t("budget.amountPlaceholder")}
                          className="pl-9"
                        />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {transactionType === "expense"
                          ? "This will be recorded as an expense (negative)"
                          : "This will be recorded as income (positive)"}
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="transaction-description">Description *</Label>
                      <Input
                        id="transaction-description"
                        value={transactionForm.description}
                        onChange={(e) =>
                          setTransactionForm({ ...transactionForm, description: e.target.value })
                        }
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
                            subCategoryId: null,
                          });
                        }}
                      >
                        <SelectTrigger id="transaction-category">
                          <SelectValue placeholder={t("budget.selectCategoryOptional")} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">{t("budget.none")}</SelectItem>
                          {(transactionType === "income" ? incomeCategories : expenseCategories).map(
                            (category) => (
                              <SelectItem key={category.id} value={category.id.toString()}>
                                {category.name}
                              </SelectItem>
                            )
                          )}
                        </SelectContent>
                      </Select>
                    </div>

                    {transactionForm.categoryId && (
                      <div className="space-y-2">
                        <Label htmlFor="transaction-subcategory">Sub-Category</Label>
                        <Select
                          value={transactionForm.subCategoryId?.toString() || "none"}
                          onValueChange={(value) =>
                            setTransactionForm({
                              ...transactionForm,
                              subCategoryId: value === "none" ? null : parseInt(value),
                            })
                          }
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
                    {transactionType === "income" && (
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
                                  tags: transactionForm.tags.filter((t) => t !== tag),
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
                              if (e.key === "Enter") {
                                e.preventDefault();
                                const input = e.currentTarget;
                                const tag = input.value.trim();
                                if (tag && !transactionForm.tags.includes(tag)) {
                                  setTransactionForm({
                                    ...transactionForm,
                                    tags: [...transactionForm.tags, tag],
                                  });
                                  input.value = "";
                                }
                              }
                            }}
                          />
                          {allIncomeTags.filter((t) => !transactionForm.tags.includes(t)).length > 0 && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="outline" size="sm">
                                  <Plus className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="start" className="max-h-48 overflow-y-auto">
                                {allIncomeTags
                                  .filter((t) => !transactionForm.tags.includes(t))
                                  .map((tag) => (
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
                      disabled={
                        !transactionForm.description ||
                        !transactionForm.accountId ||
                        transactionForm.amount <= 0
                      }
                    >
                      {editingTransaction
                        ? t("budget.updateTransaction") + " " + t("budget.transactions")
                        : t("budget.createTransaction")}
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
              <Select
                value={filterAccountId?.toString() || "all"}
                onValueChange={(v) => setFilterAccountId(v === "all" ? null : parseInt(v))}
              >
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder={t("budget.allAccounts")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("budget.filter.allAccounts")}</SelectItem>
                  {accounts.map((acc) => (
                    <SelectItem key={acc.id} value={acc.id.toString()}>
                      {acc.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={filterCategoryId?.toString() || "all"}
                onValueChange={(v) => setFilterCategoryId(v === "all" ? null : parseInt(v))}
              >
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder={t("budget.filter.allCategories")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("budget.filter.allCategories")}</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id.toString()}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={dateRange}
                onValueChange={(v: "week" | "month" | "year" | "all") => setDateRange(v)}
              >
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
              {(searchQuery || filterAccountId || filterCategoryId || dateRange !== "month") && (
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
            <div className="space-y-3">
              {filteredTransactions.map((transaction) => {
                const account = accounts.find((a) => a.id === transaction.accountId);
                const category = categories.find((c) => c.id === transaction.categoryId);
                const subCategory = transaction.subCategoryId
                  ? subCategories.find((s) => s.id === transaction.subCategoryId)
                  : null;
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
                            <p>
                              {new Date(transaction.date).toLocaleDateString("en-US", {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              })}
                            </p>
                            {category && (
                              <div className="flex gap-1 flex-wrap">
                                <Badge variant="outline" className="text-xs">
                                  {category.name}
                                </Badge>
                                {subCategory && (
                                  <Badge variant="secondary" className="text-xs">
                                    {subCategory.name}
                                  </Badge>
                                )}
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
                          <p className={`text-lg font-bold ${isIncome ? "text-green-600" : "text-red-600"}`}>
                            {isIncome ? "+" : "-"}
                            {formatCurrency(Math.abs(transaction.amount))}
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
                                  const isIncome = transaction.amount > 0;
                                  setTransactionType(isIncome ? "income" : "expense");
                                  setTransactionForm({
                                    accountId: transaction.accountId,
                                    amount: Math.abs(transaction.amount),
                                    description: transaction.description,
                                    categoryId: transaction.categoryId,
                                    subCategoryId: transaction.subCategoryId,
                                    tags: transaction.tags || [],
                                    date: transaction.date.split("T")[0],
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
                                  setDeleteTarget({
                                    type: "transaction",
                                    id: transaction.id,
                                    name: transaction.description,
                                  });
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
                    const account = accounts.find((a) => a.id === transaction.accountId);
                    const category = categories.find((c) => c.id === transaction.categoryId);
                    const subCategory = transaction.subCategoryId
                      ? subCategories.find((s) => s.id === transaction.subCategoryId)
                      : null;
                    const isIncome = transaction.amount > 0;

                    return (
                      <TableRow key={transaction.id}>
                        <TableCell className="font-medium">
                          {new Date(transaction.date).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          })}
                        </TableCell>
                        <TableCell>{account?.name || "Unknown"}</TableCell>
                        <TableCell>{transaction.description}</TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            {category ? (
                              <div className="flex gap-1">
                                <Badge variant="outline">{category.name}</Badge>
                                {subCategory && (
                                  <Badge variant="secondary">{subCategory.name}</Badge>
                                )}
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
                        <TableCell
                          className={`text-right font-semibold ${isIncome ? "text-green-600" : "text-red-600"}`}
                        >
                          <div className="flex items-center justify-end gap-1">
                            {isIncome ? (
                              <ArrowUpRight className="h-3 w-3" />
                            ) : (
                              <ArrowDownRight className="h-3 w-3" />
                            )}
                            {formatCurrency(Math.abs(transaction.amount))}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                const isIncome = transaction.amount > 0;
                                setTransactionType(isIncome ? "income" : "expense");
                                setTransactionForm({
                                  accountId: transaction.accountId,
                                  amount: Math.abs(transaction.amount),
                                  description: transaction.description,
                                  categoryId: transaction.categoryId,
                                  subCategoryId: transaction.subCategoryId,
                                  tags: transaction.tags || [],
                                  date: transaction.date.split("T")[0],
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
                                setDeleteTarget({
                                  type: "transaction",
                                  id: transaction.id,
                                  name: transaction.description,
                                });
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
  );
}
