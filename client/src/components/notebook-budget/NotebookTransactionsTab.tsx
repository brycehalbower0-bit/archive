import "./NotebookTransactionsTab.css";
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
    <TabsContent value="transactions" className="nb-transactions-tab">
      <NotebookPanel elevation={1}>
        <div className="nb-transactions-tab__header">
          <div>
            <h2 className="nb-transactions-tab__title">Transactions</h2>
            <p className="nb-transactions-tab__subtitle">Track income and expenses</p>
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
                <Plus className="icon-xs" />
                {t("budget.addTransaction")}
              </NotebookButton>
            </DialogTrigger>
            <DialogContent className="nb-transactions-tab__dialog">
              <DialogHeader>
                <DialogTitle className="nb-transactions-tab__dialog-title">
                  {editingTransaction ? t("budget.editTransaction") : t("budget.createTransaction")}
                </DialogTitle>
                <DialogDescription className="nb-transactions-tab__dialog-desc">
                  {editingTransaction
                    ? t("budget.updateTransactionDetails")
                    : t("budget.recordNewTransaction")}
                </DialogDescription>
              </DialogHeader>
              <div className="nb-transactions-tab__dialog-form">
                {!editingTransaction && (
                  <div className="nb-transactions-tab__field">
                    <Label className="nb-transactions-tab__field-label">Transaction Type</Label>
                    <div className="nb-transactions-tab__type-grid">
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
                        <ArrowDownRight className="icon-xs" />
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
                        <ArrowUpRight className="icon-xs" />
                        Income
                      </NotebookButton>
                    </div>
                  </div>
                )}

                <div className="nb-transactions-tab__field">
                  <Label htmlFor="transaction-account" className="nb-transactions-tab__field-label">Account *</Label>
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
                      className="nb-transactions-tab__select-trigger"
                    >
                      <SelectValue placeholder={t("budget.selectAccount")} />
                    </SelectTrigger>
                    <SelectContent className="nb-transactions-tab__select-content">
                      <SelectItem value="none">{t("budget.none")}</SelectItem>
                      {accounts.map((account) => (
                        <SelectItem key={account.id} value={account.id.toString()}>
                          {account.name} ({formatCurrency(account.balance)})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="nb-transactions-tab__field">
                  <Label htmlFor="transaction-amount" className="nb-transactions-tab__field-label">Amount *</Label>
                  <div className="nb-transactions-tab__amount-wrapper">
                    <DollarSign className="nb-transactions-tab__amount-icon" />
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
                      className="nb-transactions-tab__amount-input"
                    />
                  </div>
                </div>

                <div className="nb-transactions-tab__field">
                  <Label htmlFor="transaction-description" className="nb-transactions-tab__field-label">Description *</Label>
                  <NotebookInput
                    id="transaction-description"
                    value={transactionForm.description}
                    onChange={(e) =>
                      setTransactionForm({ ...transactionForm, description: e.target.value })
                    }
                    placeholder={t("budget.descriptionPlaceholder")}
                  />
                </div>

                <div className="nb-transactions-tab__field">
                  <Label htmlFor="transaction-category" className="nb-transactions-tab__field-label">Category</Label>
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
                      className="nb-transactions-tab__select-trigger"
                    >
                      <SelectValue placeholder={t("budget.selectCategoryOptional")} />
                    </SelectTrigger>
                    <SelectContent className="nb-transactions-tab__select-content">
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
                  <div className="nb-transactions-tab__field">
                    <Label htmlFor="transaction-subcategory" className="nb-transactions-tab__field-label">Sub-Category</Label>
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
                        className="nb-transactions-tab__select-trigger"
                      >
                        <SelectValue placeholder={t("budget.selectSubCategoryOptional")} />
                      </SelectTrigger>
                      <SelectContent className="nb-transactions-tab__select-content">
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

                <div className="nb-transactions-tab__field">
                  <Label htmlFor="transaction-date" className="nb-transactions-tab__field-label">Date *</Label>
                  <NotebookInput
                    id="transaction-date"
                    type="date"
                    value={transactionForm.date}
                    onChange={(e) => setTransactionForm({ ...transactionForm, date: e.target.value })}
                  />
                </div>

                {transactionType === "income" && (
                  <div className="nb-transactions-tab__field">
                    <Label htmlFor="transaction-tags" className="nb-transactions-tab__field-label">Tags</Label>
                    <div className="nb-transactions-tab__tags-wrap">
                      {transactionForm.tags.map((tag) => (
                        <NotebookBadge
                          key={tag}
                          variant="outline"
                          className="nb-transactions-tab__tag-badge"
                          onClick={() => {
                            setTransactionForm({
                              ...transactionForm,
                              tags: transactionForm.tags.filter((t) => t !== tag),
                            });
                          }}
                        >
                          {tag}
                          <X className="icon-2xs" />
                        </NotebookBadge>
                      ))}
                    </div>
                    <div className="nb-transactions-tab__tags-input-row">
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
                  className="nb-transactions-tab__submit-btn"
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
        <div className="nb-transactions-tab__filters">
          <div className="nb-transactions-tab__filter-row">
            <div className="nb-transactions-tab__search-wrapper">
              <Search className="nb-transactions-tab__search-icon" />
              <NotebookInput
                placeholder={t("budget.searchTransactions")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="nb-transactions-tab__search-input"
              />
            </div>
            <Select
              value={filterAccountId?.toString() || "all"}
              onValueChange={(v) => setFilterAccountId(v === "all" ? null : parseInt(v))}
            >
              <SelectTrigger className="nb-transactions-tab__filter-select--account nb-transactions-tab__select-trigger">
                <SelectValue placeholder={t("budget.allAccounts")} />
              </SelectTrigger>
              <SelectContent className="nb-transactions-tab__select-content">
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
              <SelectTrigger className="nb-transactions-tab__filter-select--category nb-transactions-tab__select-trigger">
                <SelectValue placeholder={t("budget.filter.allCategories")} />
              </SelectTrigger>
              <SelectContent className="nb-transactions-tab__select-content">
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
              <SelectTrigger className="nb-transactions-tab__filter-select--date nb-transactions-tab__select-trigger">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="nb-transactions-tab__select-content">
                <SelectItem value="week">{t("budget.filter.lastWeek")}</SelectItem>
                <SelectItem value="month">{t("budget.filter.lastMonth")}</SelectItem>
                <SelectItem value="year">{t("budget.filter.lastYear")}</SelectItem>
                <SelectItem value="all">{t("budget.filter.allTime")}</SelectItem>
              </SelectContent>
            </Select>
            {(searchQuery || filterAccountId || filterCategoryId || dateRange !== "month") && (
              <NotebookButton variant="outline" onClick={resetFilters}>
                <X className="icon-xs" />
                Clear
              </NotebookButton>
            )}
          </div>
        </div>

        {/* Transactions List */}
        {filteredTransactions.length === 0 ? (
          <div className="nb-transactions-tab__empty">
            <Wallet className="nb-transactions-tab__empty-icon" />
            <p className="nb-transactions-tab__empty-text">
              {transactions.length === 0
                ? t("budget.noTransactionsYet")
                : "No transactions match your filters."}
            </p>
          </div>
        ) : (
          <div className="nb-transactions-tab__list">
            {filteredTransactions.map((transaction) => {
              const account = accounts.find((a) => a.id === transaction.accountId);
              const category = categories.find((c) => c.id === transaction.categoryId);
              const subCategory = subCategories.find((s) => s.id === transaction.subCategoryId);
              const isIncome = transaction.amount > 0;

              return (
                <NotebookCard key={transaction.id} elevation={0} className="nb-pasted">
                  <div className="nb-transactions-tab__tx-inner">
                    <div className="nb-transactions-tab__tx-row">
                      <div className="nb-transactions-tab__tx-body">
                        <div className="nb-transactions-tab__tx-title-row">
                          {isIncome ? (
                            <ArrowUpRight className="nb-transactions-tab__tx-icon--income" />
                          ) : (
                            <ArrowDownRight className="nb-transactions-tab__tx-icon--expense" />
                          )}
                          <p className="nb-transactions-tab__tx-desc">{transaction.description}</p>
                        </div>
                        <div className="nb-transactions-tab__tx-meta">
                          <p>{account?.name || "Unknown Account"}</p>
                          <p>
                            {new Date(transaction.date).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })}
                          </p>
                          {category && (
                            <div className="nb-transactions-tab__tx-badges">
                              <NotebookBadge variant="outline">
                                {category.name}
                              </NotebookBadge>
                              {subCategory && (
                                <NotebookBadge variant="outline">
                                  {subCategory.name}
                                </NotebookBadge>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="nb-transactions-tab__tx-aside">
                        <p className={isIncome ? "nb-transactions-tab__tx-amount--income" : "nb-transactions-tab__tx-amount--expense"}>
                          {isIncome ? "+" : "-"}
                          {formatCurrency(Math.abs(transaction.amount))}
                        </p>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <NotebookButton variant="outline" className="nb-transactions-tab__tx-menu-btn">
                              <MoreVertical className="icon-xs" />
                            </NotebookButton>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            align="end"
                            className="nb-transactions-tab__menu-content"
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
                              className="nb-transactions-tab__edit-item"
                            >
                              <Edit className="icon-xs" />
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
                              className="nb-transactions-tab__delete-item"
                            >
                              <Trash2 className="icon-xs" />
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
