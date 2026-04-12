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
import { Wallet, Plus, Trash2, Edit, DollarSign, MoreVertical } from "lucide-react";
import { NotebookPanel, NotebookCard, NotebookButton, NotebookInput } from "@/ui/notebook";
import type { Account, Transaction } from "@shared/schema";
import type { DeleteTarget } from "@/components/budget/DeleteConfirmDialog";

interface NotebookAccountsTabProps {
  accounts: Account[];
  transactions: Transaction[];
  accountDialogOpen: boolean;
  setAccountDialogOpen: (open: boolean) => void;
  editingAccount: Account | null;
  setEditingAccount: (account: Account | null) => void;
  accountForm: { name: string; balance: number };
  setAccountForm: (form: { name: string; balance: number }) => void;
  setDeleteTarget: (target: DeleteTarget | null) => void;
  setDeleteDialogOpen: (open: boolean) => void;
  handleCreateAccount: () => void;
  handleUpdateAccount: () => void;
  formatCurrency: (amount: number) => string;
  t: (key: TranslationKey) => string;
}

export function NotebookAccountsTab({
  accounts,
  transactions,
  accountDialogOpen,
  setAccountDialogOpen,
  editingAccount,
  setEditingAccount,
  accountForm,
  setAccountForm,
  setDeleteTarget,
  setDeleteDialogOpen,
  handleCreateAccount,
  handleUpdateAccount,
  formatCurrency,
  t,
}: NotebookAccountsTabProps) {
  return (
    <TabsContent value="accounts" className="space-y-4">
      <NotebookPanel elevation={1}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-2xl font-bold text-[var(--nb-ink)]">Accounts</h2>
            <p className="text-sm text-[var(--nb-ink-muted)]">Manage your financial accounts</p>
          </div>
          <Dialog open={accountDialogOpen} onOpenChange={setAccountDialogOpen}>
            <DialogTrigger asChild>
              <NotebookButton
                onClick={() => {
                  setEditingAccount(null);
                  setAccountForm({ name: "", balance: 0 });
                }}
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Account
              </NotebookButton>
            </DialogTrigger>
            <DialogContent className="bg-[var(--nb-surface)] border-[var(--nb-border)]">
              <DialogHeader>
                <DialogTitle className="text-[var(--nb-ink)]">
                  {editingAccount ? t("budget.editAccount") : t("budget.createAccount")}
                </DialogTitle>
                <DialogDescription className="text-[var(--nb-ink-muted)]">
                  {editingAccount ? t("budget.updateAccountInfo") : t("budget.addNewAccountDescription")}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="account-name" className="text-[var(--nb-ink)]">Account Name *</Label>
                  <NotebookInput
                    id="account-name"
                    value={accountForm.name}
                    onChange={(e) => setAccountForm({ ...accountForm, name: e.target.value })}
                    placeholder={t("budget.accountNamePlaceholder")}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="account-balance" className="text-[var(--nb-ink)]">
                    {editingAccount ? "Current Balance" : "Initial Balance"} *
                  </Label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--nb-ink-muted)]" />
                    <NotebookInput
                      id="account-balance"
                      type="number"
                      step="0.01"
                      value={accountForm.balance}
                      onChange={(e) =>
                        setAccountForm({ ...accountForm, balance: parseFloat(e.target.value) || 0 })
                      }
                      placeholder="0.00"
                      className="pl-9"
                    />
                  </div>
                </div>
                <NotebookButton
                  onClick={editingAccount ? handleUpdateAccount : handleCreateAccount}
                  className="w-full"
                  disabled={!accountForm.name.trim()}
                >
                  {editingAccount
                    ? t("common.update") + " " + t("budget.account")
                    : t("budget.createAccount")}
                </NotebookButton>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {accounts.length === 0 ? (
          <div className="text-center py-12 space-y-3">
            <Wallet className="h-12 w-12 mx-auto text-[var(--nb-ink-muted)]/50" />
            <p className="font-medium text-[var(--nb-ink)]">No accounts yet</p>
            <p className="text-sm text-[var(--nb-ink-muted)]">{t("budget.createFirstAccount")}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {accounts.map((account) => {
              const accountTransactions = transactions.filter((tx) => tx.accountId === account.id);
              return (
                <NotebookCard key={account.id} elevation={0} className="nb-pasted">
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <p className="font-semibold text-lg text-[var(--nb-ink)] mb-1">{account.name}</p>
                        <p
                          className="text-2xl font-bold mb-2"
                          style={{ color: account.balance >= 0 ? "rgb(22 163 74)" : "rgb(220 38 38)" }}
                        >
                          {formatCurrency(account.balance)}
                        </p>
                        <p className="text-xs text-[var(--nb-ink-muted)]">
                          {accountTransactions.length}{" "}
                          {accountTransactions.length === 1 ? "transaction" : "transactions"}
                        </p>
                      </div>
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
                              setEditingAccount(account);
                              setAccountForm({ name: account.name, balance: account.balance });
                              setAccountDialogOpen(true);
                            }}
                            className="text-[var(--nb-ink)]"
                          >
                            <Edit className="h-4 w-4 mr-2" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => {
                              setDeleteTarget({ type: "account", id: account.id, name: account.name });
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
                </NotebookCard>
              );
            })}
          </div>
        )}
      </NotebookPanel>
    </TabsContent>
  );
}
