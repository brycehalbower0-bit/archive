import type { TranslationKey } from "@/lib/i18n";
import { TabsContent } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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
import { NotebookPanel, NotebookCard, NotebookButton, NotebookBadge, NotebookInput } from "@/ui/notebook";
import type { Account, Category, SubCategory, Transaction } from "@shared/schema";
import type { DeleteTarget } from "@/components/budget/DeleteConfirmDialog";

interface TransactionForm {
  accountId: number;
  amount: number;
  description: string;
  categoryId: number | null;
  subCategoryId: number | null;
  tags: string[];
  date: string;
}

interface NotebookTransactionsTabProps {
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
  formatCurrency: (amount: number) => string;
  t: (key: TranslationKey) => string;
}

export function NotebookTransactionsTab({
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
  formatCurrency,
  t,
}: NotebookTransactionsTabProps) {
  return (
    <TabsContent value="transactions" className="space-y-4">
      <NotebookPanel elevation={1}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-2xl font-bold text-[var(--nb-ink)]">Transactions</h2>
            <p className="text-sm text-[var(--nb-ink-muted)]">Track income and expenses</p>
          </div>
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
              <NotebookButton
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
              >
                <Plus className="h-4 w-4 mr-2" />
                {t("budget.addTransaction")}
              </NotebookButton>
            </DialogTrigger>
            <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto bg-[var(--nb-surface)] border-2 border-[var(--nb-border)]">
              <DialogHeader>
                <DialogTitle className="text-[var(--nb-ink)]">
                  {editingTransaction ? t("budget.editTransaction") : t("budget.createTransaction")}
                </DialogTitle>
                <DialogDescription className="text-[var(--nb-ink-muted)]">
                  {editingTransaction
                    ? t("budget.updateTransactionDetails")
                    : t("budget.recordNewTransaction")}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                {!editingTransaction && (
                  <div className="space-y-2">
                    <Label className="text-[var(--nb-ink)]">Transaction Type</Label>
                    <div className="grid grid-cols-2 gap-2">
                      <NotebookButton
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
                      >
                        <ArrowDownRight className="h-4 w-4 mr-2" />
                        Expense
                      </NotebookButton>
                      <NotebookButton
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
                      >
                        <ArrowUpRight className="h-4 w-4 mr-2" />
                        Income
                      </NotebookButton>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="transaction-account" className="text-[var(--nb-ink)]">Account *</Label>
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
                    <SelectTrigger
                      id="transaction-account"
                      className="bg-[var(--nb-surface)] border-[var(--nb-border)]"
                    >
                      <SelectValue placeholder={t("budget.selectAccount")} />
                    </SelectTrigger>
                    <SelectContent className="bg-[var(--nb-surface)] border-[var(--nb-border)]">
                      <SelectItem value="none">{t("budget.none")}</SelectItem>
                      {accounts.map((account) => (
                        <SelectItem key={account.id} value={account.id.toString()}>
                          {account.name} ({formatCurrency(account.balance)})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="transaction-amount" className="text-[var(--nb-ink)]">Amount *</Label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--nb-ink-muted)]" />
                    <NotebookInput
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
                </div>

                <div className="space-y-2">
                  <Label htmlFor="transaction-description" className="text-[var(--nb-ink)]">Description *</Label>
                  <NotebookInput
                    id="transaction-description"
                    value={transactionForm.description}
                    onChange={(e) =>
                      setTransactionForm({ ...transactionForm, description: e.target.value })
                    }
                    placeholder={t("budget.descriptionPlaceholder")}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="transaction-category" className="text-[var(--nb-ink)]">Category</Label>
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
                    <SelectTrigger
                      id="transaction-category"
                      className="bg-[var(--nb-surface)] border-[var(--nb-border)]"
                    >
                      <SelectValue placeholder={t("budget.selectCategoryOptional")} />
                    </SelectTrigger>
                    <SelectContent className="bg-[var(--nb-surface)] border-[var(--nb-border)]">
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
                    <Label htmlFor="transaction-subcategory" className="text-[var(--nb-ink)]">Sub-Category</Label>
                    <Select
                      value={transactionForm.subCategoryId?.toString() || "none"}
                      onValueChange={(value) =>
                        setTransactionForm({
                          ...transactionForm,
                          subCategoryId: value === "none" ? null : parseInt(value),
                        })
                      }
                    >
                      <SelectTrigger
                        id="transaction-subcategory"
                        className="bg-[var(--nb-surface)] border-[var(--nb-border)]"
                      >
                        <SelectValue placeholder={t("budget.selectSubCategoryOptional")} />
                      </SelectTrigger>
                      <SelectContent className="bg-[var(--nb-surface)] border-[var(--nb-border)]">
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
                  <Label htmlFor="transaction-date" className="text-[var(--nb-ink)]">Date *</Label>
                  <NotebookInput
                    id="transaction-date"
                    type="date"
                    value={transactionForm.date}
                    onChange={(e) => setTransactionForm({ ...transactionForm, date: e.target.value })}
                  />
                </div>

                {transactionType === "income" && (
                  <div className="space-y-2">
                    <Label htmlFor="transaction-tags" className="text-[var(--nb-ink)]">Tags</Label>
                    <div className="flex flex-wrap gap-2 mb-2">
                      {transactionForm.tags.map((tag) => (
                        <NotebookBadge
                          key={tag}
                          variant="outline"
                          className="cursor-pointer"
                          onClick={() => {
                            setTransactionForm({
                              ...transactionForm,
                              tags: transactionForm.tags.filter((t) => t !== tag),
                            });
                          }}
                        >
                          {tag}
                          <X className="ml-1 h-3 w-3" />
                        </NotebookBadge>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <NotebookInput
                        id="transaction-tags"
                        placeholder="Type tag and press Enter"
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
                    </div>
                  </div>
                )}

                <NotebookButton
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
                </NotebookButton>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Filters */}
        <div className="space-y-3 mb-4">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--nb-ink-muted)]" />
              <NotebookInput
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
              <SelectTrigger className="w-full sm:w-[180px] bg-[var(--nb-surface)] border-[var(--nb-border)]">
                <SelectValue placeholder={t("budget.allAccounts")} />
              </SelectTrigger>
              <SelectContent className="bg-[var(--nb-surface)] border-[var(--nb-border)]">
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
              <SelectTrigger className="w-full sm:w-[180px] bg-[var(--nb-surface)] border-[var(--nb-border)]">
                <SelectValue placeholder={t("budget.filter.allCategories")} />
              </SelectTrigger>
              <SelectContent className="bg-[var(--nb-surface)] border-[var(--nb-border)]">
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
              <SelectTrigger className="w-full sm:w-[140px] bg-[var(--nb-surface)] border-[var(--nb-border)]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-[var(--nb-surface)] border-[var(--nb-border)]">
                <SelectItem value="week">{t("budget.filter.lastWeek")}</SelectItem>
                <SelectItem value="month">{t("budget.filter.lastMonth")}</SelectItem>
                <SelectItem value="year">{t("budget.filter.lastYear")}</SelectItem>
                <SelectItem value="all">{t("budget.filter.allTime")}</SelectItem>
              </SelectContent>
            </Select>
            {(searchQuery || filterAccountId || filterCategoryId || dateRange !== "month") && (
              <NotebookButton variant="outline" onClick={resetFilters}>
                <X className="h-4 w-4 mr-2" />
                Clear
              </NotebookButton>
            )}
          </div>
        </div>

        {/* Transactions List */}
        {filteredTransactions.length === 0 ? (
          <div className="text-center py-12 space-y-2">
            <Wallet className="h-12 w-12 mx-auto text-[var(--nb-ink-muted)]/50" />
            <p className="text-[var(--nb-ink-muted)]">
              {transactions.length === 0
                ? t("budget.noTransactionsYet")
                : "No transactions match your filters."}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredTransactions.map((transaction) => {
              const account = accounts.find((a) => a.id === transaction.accountId);
              const category = categories.find((c) => c.id === transaction.categoryId);
              const subCategory = subCategories.find((s) => s.id === transaction.subCategoryId);
              const isIncome = transaction.amount > 0;

              return (
                <NotebookCard key={transaction.id} elevation={0} className="nb-pasted">
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          {isIncome ? (
                            <ArrowUpRight className="h-4 w-4 text-green-600 flex-shrink-0" />
                          ) : (
                            <ArrowDownRight className="h-4 w-4 text-red-600 flex-shrink-0" />
                          )}
                          <p className="font-semibold text-[var(--nb-ink)]">{transaction.description}</p>
                        </div>
                        <div className="space-y-1 text-sm text-[var(--nb-ink-muted)]">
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
                              <NotebookBadge variant="outline" className="text-xs">
                                {category.name}
                              </NotebookBadge>
                              {subCategory && (
                                <NotebookBadge variant="outline" className="text-xs">
                                  {subCategory.name}
                                </NotebookBadge>
                              )}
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
                            <NotebookButton variant="outline" className="h-8 w-8 p-0">
                              <MoreVertical className="h-4 w-4" />
                            </NotebookButton>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            align="end"
                            className="bg-[var(--nb-surface)] border-[var(--nb-border)]"
                          >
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
                              className="text-[var(--nb-ink)]"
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
                  </div>
                </NotebookCard>
              );
            })}
          </div>
        )}
      </NotebookPanel>
    </TabsContent>
  );
}
