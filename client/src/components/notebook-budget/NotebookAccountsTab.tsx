import "./NotebookAccountsTab.css";
import type { TranslationKey } from "@/lib/i18n";
import { TabsContent } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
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
    <TabsContent value="accounts" className="nb-accounts-tab">
      <NotebookPanel elevation={1}>
        <div className="nb-accounts-tab__header">
          <div>
            <h2 className="nb-accounts-tab__title">Accounts</h2>
            <p className="nb-accounts-tab__subtitle">Manage your financial accounts</p>
          </div>
          <Dialog open={accountDialogOpen} onOpenChange={setAccountDialogOpen}>
            <DialogTrigger asChild>
              <NotebookButton
                onClick={() => {
                  setEditingAccount(null);
                  setAccountForm({ name: "", balance: 0 });
                }}
              >
                <Plus className="icon-xs" />
                Add Account
              </NotebookButton>
            </DialogTrigger>
            <DialogContent className="nb-accounts-tab__dialog">
              <DialogHeader>
                <DialogTitle className="nb-accounts-tab__dialog-title">
                  {editingAccount ? t("budget.editAccount") : t("budget.createAccount")}
                </DialogTitle>
                <DialogDescription className="nb-accounts-tab__dialog-desc">
                  {editingAccount ? t("budget.updateAccountInfo") : t("budget.addNewAccountDescription")}
                </DialogDescription>
              </DialogHeader>
              <div className="nb-accounts-tab__dialog-form">
                <div className="nb-accounts-tab__field">
                  <Label htmlFor="account-name" className="nb-accounts-tab__field-label">Account Name *</Label>
                  <NotebookInput
                    id="account-name"
                    value={accountForm.name}
                    onChange={(e) => setAccountForm({ ...accountForm, name: e.target.value })}
                    placeholder={t("budget.accountNamePlaceholder")}
                  />
                </div>
                <div className="nb-accounts-tab__field">
                  <Label htmlFor="account-balance" className="nb-accounts-tab__field-label">
                    {editingAccount ? "Current Balance" : "Initial Balance"} *
                  </Label>
                  <div className="nb-accounts-tab__amount-wrapper">
                    <DollarSign className="nb-accounts-tab__amount-icon" />
                    <NotebookInput
                      id="account-balance"
                      type="number"
                      step="0.01"
                      value={accountForm.balance}
                      onChange={(e) =>
                        setAccountForm({ ...accountForm, balance: parseFloat(e.target.value) || 0 })
                      }
                      placeholder="0.00"
                      className="nb-accounts-tab__amount-input"
                    />
                  </div>
                </div>
                <NotebookButton
                  onClick={editingAccount ? handleUpdateAccount : handleCreateAccount}
                  className="nb-accounts-tab__submit-btn"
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
          <div className="nb-accounts-tab__empty">
            <Wallet className="nb-accounts-tab__empty-icon" />
            <p className="nb-accounts-tab__empty-title">No accounts yet</p>
            <p className="nb-accounts-tab__empty-desc">{t("budget.createFirstAccount")}</p>
          </div>
        ) : (
          <div className="nb-accounts-tab__list">
            {accounts.map((account) => {
              const accountTransactions = transactions.filter((tx) => tx.accountId === account.id);
              return (
                <NotebookCard key={account.id} elevation={0} className="nb-pasted">
                  <div className="nb-accounts-tab__card-inner">
                    <div className="nb-accounts-tab__card-row">
                      <div className="nb-accounts-tab__card-body">
                        <p className="nb-accounts-tab__account-name">{account.name}</p>
                        <p
                          className="nb-accounts-tab__account-balance"
                          style={{ color: account.balance >= 0 ? "rgb(22 163 74)" : "rgb(220 38 38)" }}
                        >
                          {formatCurrency(account.balance)}
                        </p>
                        <p className="nb-accounts-tab__account-txcount">
                          {accountTransactions.length}{" "}
                          {accountTransactions.length === 1 ? "transaction" : "transactions"}
                        </p>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <NotebookButton variant="outline" className="nb-accounts-tab__menu-btn">
                            <MoreVertical className="icon-xs" />
                          </NotebookButton>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          align="end"
                          className="nb-accounts-tab__menu-content"
                        >
                          <DropdownMenuItem
                            onClick={() => {
                              setEditingAccount(account);
                              setAccountForm({ name: account.name, balance: account.balance });
                              setAccountDialogOpen(true);
                            }}
                            className="nb-accounts-tab__edit-item"
                          >
                            <Edit className="icon-xs" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => {
                              setDeleteTarget({ type: "account", id: account.id, name: account.name });
                              setDeleteDialogOpen(true);
                            }}
                            className="nb-accounts-tab__delete-item"
                          >
                            <Trash2 className="icon-xs" />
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
