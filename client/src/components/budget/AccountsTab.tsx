import "./AccountsTab.css";
import type { TranslationKey } from "@/lib/i18n";
import { TabsContent } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Wallet, Plus, Trash2, Edit, DollarSign, MoreVertical } from "lucide-react";
import type { Account, Transaction } from "@shared/schema";
import type { DeleteTarget } from "./DeleteConfirmDialog";

interface AccountsTabProps {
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
  isMobile: boolean;
  formatCurrency: (amount: number) => string;
  t: (key: TranslationKey) => string;
}

export function AccountsTab({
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
  isMobile,
  formatCurrency,
  t,
}: AccountsTabProps) {
  return (
    <TabsContent value="accounts" className="accounts-tab">
      <Card>
        <CardHeader>
          <div className="accounts-tab__header-row">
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
                  className="accounts-tab__add-btn"
                >
                  <Plus className="icon-xs" />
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
                <div className="accounts-tab__dialog-form">
                  <div className="accounts-tab__field">
                    <Label htmlFor="account-name">Account Name *</Label>
                    <Input
                      id="account-name"
                      value={accountForm.name}
                      onChange={(e) => setAccountForm({ ...accountForm, name: e.target.value })}
                      placeholder={t("budget.accountNamePlaceholder")}
                    />
                  </div>
                  <div className="accounts-tab__field">
                    <Label htmlFor="account-balance">
                      {editingAccount ? "Current Balance" : "Initial Balance"} *
                    </Label>
                    <div className="accounts-tab__amount-wrapper">
                      <DollarSign className="accounts-tab__amount-icon" />
                      <Input
                        id="account-balance"
                        type="number"
                        step="0.01"
                        value={accountForm.balance}
                        onChange={(e) => setAccountForm({ ...accountForm, balance: parseFloat(e.target.value) || 0 })}
                        placeholder="0.00"
                        className="accounts-tab__amount-input"
                      />
                    </div>
                    <p className="accounts-tab__hint">
                      {editingAccount ? t("budget.updateBalanceDescription") : t("budget.startingBalanceDescription")}
                    </p>
                  </div>
                  <Button
                    onClick={editingAccount ? handleUpdateAccount : handleCreateAccount}
                    className="accounts-tab__submit-btn"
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
            <div className="accounts-tab__empty">
              <Wallet className="accounts-tab__empty-icon" />
              <div>
                <p className="accounts-tab__empty-title">No accounts yet</p>
                <p className="accounts-tab__empty-desc">{t("budget.createFirstAccount")}</p>
              </div>
            </div>
          ) : isMobile ? (
            <div className="accounts-tab__card-list">
              {accounts.map((account) => {
                const accountTransactions = transactions.filter((t) => t.accountId === account.id);
                return (
                  <Card key={account.id} className="accounts-tab__card-overflow">
                    <CardContent className="accounts-tab__card-inner">
                      <div className="accounts-tab__card-row">
                        <div className="accounts-tab__card-body">
                          <p className="accounts-tab__account-name">{account.name}</p>
                          <p
                            className="accounts-tab__account-balance"
                            style={{ color: account.balance >= 0 ? "rgb(22 163 74)" : "rgb(220 38 38)" }}
                          >
                            {formatCurrency(account.balance)}
                          </p>
                          <p className="accounts-tab__account-txcount">
                            {accountTransactions.length}{" "}
                            {accountTransactions.length === 1 ? "transaction" : "transactions"}
                          </p>
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <MoreVertical className="icon-xs" />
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
                              <Edit className="icon-xs" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => {
                                setDeleteTarget({ type: "account", id: account.id, name: account.name });
                                setDeleteDialogOpen(true);
                              }}
                              className="accounts-tab__delete-item"
                            >
                              <Trash2 className="icon-xs" />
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
            <div className="accounts-tab__table-wrapper">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Balance</TableHead>
                    <TableHead>Transactions</TableHead>
                    <TableHead className="accounts-tab__actions-head">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {accounts.map((account) => {
                    const accountTransactions = transactions.filter((t) => t.accountId === account.id);
                    return (
                      <TableRow key={account.id}>
                        <TableCell className="accounts-tab__name-cell">{account.name}</TableCell>
                        <TableCell>
                          <span className={account.balance >= 0 ? "accounts-tab__balance--positive" : "accounts-tab__balance--negative"}>
                            {formatCurrency(account.balance)}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{accountTransactions.length}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="accounts-tab__table-actions">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setEditingAccount(account);
                                setAccountForm({ name: account.name, balance: account.balance });
                                setAccountDialogOpen(true);
                              }}
                            >
                              <Edit className="icon-xs" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setDeleteTarget({ type: "account", id: account.id, name: account.name });
                                setDeleteDialogOpen(true);
                              }}
                            >
                              <Trash2 className="accounts-tab__delete-icon icon-xs" />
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
  );
}
