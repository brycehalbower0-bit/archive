import "./TransactionsTab.css";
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
    <TabsContent value="transactions" className="transactions-tab-content">
      <Card>
        <CardHeader className="transactions-card-header">
          <div className="transactions-header-row">
            <div className="transactions-title-group">
              <CardTitle>Transactions</CardTitle>
              <CardDescription>Track income and expenses</CardDescription>
            </div>
            <div className="transactions-header-actions">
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
                    className="transactions-add-btn"
                  >
                    <Plus className="transactions-add-btn-icon" />
                    <span className="transactions-add-btn-label-full">{t("budget.addTransaction")}</span>
                    <span className="transactions-add-btn-label-short">{t("budget.add")}</span>
                  </Button>
                </DialogTrigger>
                <DialogContent className="transactions-dialog-content">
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
                  <div className="transactions-dialog-fields">
                    {/* Transaction Type Toggle */}
                    {!editingTransaction && (
                      <div className="transactions-field-group">
                        <Label>Transaction Type</Label>
                        <div className="transactions-type-grid">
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
                            className="transactions-type-btn"
                          >
                            <ArrowDownRight className="transactions-type-icon--expense" />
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
                            className="transactions-type-btn"
                          >
                            <ArrowUpRight className="transactions-type-icon--income" />
                            Income
                          </Button>
                        </div>
                      </div>
                    )}

                    <div className="transactions-field-group">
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
                        <p className="transactions-hint-text">{t("budget.createAccountFirst")}</p>
                      )}
                    </div>

                    <div className="transactions-field-group">
                      <Label htmlFor="transaction-amount">Amount *</Label>
                      <div className="transactions-amount-wrapper">
                        <DollarSign className="transactions-amount-icon" />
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
                          className="transactions-amount-input"
                        />
                      </div>
                      <p className="transactions-hint-text">
                        {transactionType === "expense"
                          ? "This will be recorded as an expense (negative)"
                          : "This will be recorded as income (positive)"}
                      </p>
                    </div>

                    <div className="transactions-field-group">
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

                    <div className="transactions-field-group">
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
                      <div className="transactions-field-group">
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

                    <div className="transactions-field-group">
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
                      <div className="transactions-field-group">
                        <Label htmlFor="transaction-tags">Tags</Label>
                        <div className="transactions-tags-wrap">
                          {transactionForm.tags.map((tag) => (
                            <Badge
                              key={tag}
                              variant="secondary"
                              className="transactions-tag-badge"
                              onClick={() => {
                                setTransactionForm({
                                  ...transactionForm,
                                  tags: transactionForm.tags.filter((t) => t !== tag),
                                });
                              }}
                            >
                              {tag}
                              <X className="transactions-tag-x" />
                            </Badge>
                          ))}
                        </div>
                        <div className="transactions-tags-input-row">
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
                                  <Plus className="transactions-add-btn-icon" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="start" className="transactions-tags-dropdown-content">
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
                      className="transactions-submit-btn"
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
          <div className="transactions-filters">
            <div className="transactions-filter-row">
              <div className="transactions-search-wrapper">
                <Search className="transactions-search-icon" />
                <Input
                  placeholder={t("budget.searchTransactions")}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="transactions-search-input"
                />
              </div>
              <Select
                value={filterAccountId?.toString() || "all"}
                onValueChange={(v) => setFilterAccountId(v === "all" ? null : parseInt(v))}
              >
                <SelectTrigger className="transactions-filter-select--account">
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
                <SelectTrigger className="transactions-filter-select--category">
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
                <SelectTrigger className="transactions-filter-select--date">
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
                <Button variant="outline" size="sm" onClick={resetFilters} className="transactions-clear-btn">
                  <X className="transactions-clear-icon" />
                  Clear
                </Button>
              )}
            </div>
          </div>

          {/* Transactions List/Table */}
          {filteredTransactions.length === 0 ? (
            <div className="transactions-empty">
              <Wallet className="transactions-empty-icon" />
              <p className="transactions-empty-text">
                {transactions.length === 0
                  ? t("budget.noTransactionsYet")
                  : "No transactions match your filters."}
              </p>
            </div>
          ) : isMobile ? (
            <div className="transactions-mobile-list">
              {filteredTransactions.map((transaction) => {
                const account = accounts.find((a) => a.id === transaction.accountId);
                const category = categories.find((c) => c.id === transaction.categoryId);
                const subCategory = transaction.subCategoryId
                  ? subCategories.find((s) => s.id === transaction.subCategoryId)
                  : null;
                const isIncome = transaction.amount > 0;

                return (
                  <Card key={transaction.id} className="transactions-mobile-card">
                    <CardContent className="transactions-mobile-card-inner">
                      <div className="transactions-mobile-card-row">
                        <div className="transactions-mobile-card-body">
                          <div className="transactions-mobile-card-title-row">
                            {isIncome ? (
                              <ArrowUpRight className="transactions-icon--income" />
                            ) : (
                              <ArrowDownRight className="transactions-icon--expense" />
                            )}
                            <p className="transactions-mobile-desc">{transaction.description}</p>
                          </div>
                          <div className="transactions-mobile-meta">
                            <p>{account?.name || "Unknown Account"}</p>
                            <p>
                              {new Date(transaction.date).toLocaleDateString("en-US", {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              })}
                            </p>
                            {category && (
                              <div className="transactions-badge-group">
                                <Badge variant="outline" className="transactions-badge-xs">
                                  {category.name}
                                </Badge>
                                {subCategory && (
                                  <Badge variant="secondary" className="transactions-badge-xs">
                                    {subCategory.name}
                                  </Badge>
                                )}
                              </div>
                            )}
                            {isIncome && transaction.tags && transaction.tags.length > 0 && (
                              <div className="transactions-tags-group">
                                {transaction.tags.map((tag) => (
                                  <Badge key={tag} variant="secondary" className="transactions-badge-xs">
                                    {tag}
                                  </Badge>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="transactions-mobile-amount-col">
                          <p className={isIncome ? "transactions-amount--income" : "transactions-amount--expense"}>
                            {isIncome ? "+" : "-"}
                            {formatCurrency(Math.abs(transaction.amount))}
                          </p>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm">
                                <MoreVertical className="transactions-add-btn-icon" />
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
                                <Edit className="transactions-add-btn-icon" />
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
                                className="transactions-dropdown-delete"
                              >
                                <Trash2 className="transactions-add-btn-icon" />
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
            <div className="transactions-table-wrapper">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Account</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead className="transactions-table-head-right">Amount</TableHead>
                    <TableHead className="transactions-table-head-right">Actions</TableHead>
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
                        <TableCell className="transactions-table-cell-date">
                          {new Date(transaction.date).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          })}
                        </TableCell>
                        <TableCell>{account?.name || "Unknown"}</TableCell>
                        <TableCell>{transaction.description}</TableCell>
                        <TableCell>
                          <div className="transactions-category-cell">
                            {category ? (
                              <div className="transactions-category-badges">
                                <Badge variant="outline">{category.name}</Badge>
                                {subCategory && (
                                  <Badge variant="secondary">{subCategory.name}</Badge>
                                )}
                              </div>
                            ) : (
                              <span className="transactions-table-uncategorized">Uncategorized</span>
                            )}
                            {isIncome && transaction.tags && transaction.tags.length > 0 && (
                              <div className="transactions-badge-group">
                                {transaction.tags.map((tag) => (
                                  <Badge key={tag} variant="secondary" className="transactions-badge-xs">
                                    {tag}
                                  </Badge>
                                ))}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className={isIncome ? "transactions-table-amount-cell--income" : "transactions-table-amount-cell--expense"}>
                          <div className="transactions-table-amount-inner">
                            {isIncome ? (
                              <ArrowUpRight className="transactions-table-amount-icon" />
                            ) : (
                              <ArrowDownRight className="transactions-table-amount-icon" />
                            )}
                            {formatCurrency(Math.abs(transaction.amount))}
                          </div>
                        </TableCell>
                        <TableCell className="transactions-table-actions-cell">
                          <div className="transactions-table-actions-inner">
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
                              <Edit className="transactions-add-btn-icon" />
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
                              <Trash2 className="transactions-table-delete-icon" />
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
            <div className="transactions-footer-count">
              Showing {filteredTransactions.length} of {transactions.length} transactions
            </div>
          )}
        </CardContent>
      </Card>
    </TabsContent>
  );
}
