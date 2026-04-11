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
            <div className="space-y-3">
              {accounts.map((account) => {
                const accountTransactions = transactions.filter((t) => t.accountId === account.id);
                return (
                  <Card key={account.id} className="overflow-hidden">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <p className="font-semibold text-lg mb-1">{account.name}</p>
                          <p
                            className="text-2xl font-bold mb-2"
                            style={{ color: account.balance >= 0 ? "rgb(22 163 74)" : "rgb(220 38 38)" }}
                          >
                            {formatCurrency(account.balance)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {accountTransactions.length}{" "}
                            {accountTransactions.length === 1 ? "transaction" : "transactions"}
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
                    <TableHead>Name</TableHead>
                    <TableHead>Balance</TableHead>
                    <TableHead>Transactions</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {accounts.map((account) => {
                    const accountTransactions = transactions.filter((t) => t.accountId === account.id);
                    return (
                      <TableRow key={account.id}>
                        <TableCell className="font-medium">{account.name}</TableCell>
                        <TableCell>
                          <span className={`font-semibold ${account.balance >= 0 ? "text-green-600" : "text-red-600"}`}>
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
                                setDeleteTarget({ type: "account", id: account.id, name: account.name });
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
  );
}
