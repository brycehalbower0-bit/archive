import type { TranslationKey } from "@/lib/i18n";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DollarSign, TrendingUp, TrendingDown, Wallet } from "lucide-react";

interface BudgetSummaryCardsProps {
  totalBalance: number;
  totalIncome: number;
  totalExpenses: number;
  netSavings: number;
  accountCount: number;
  incomeTransactionCount: number;
  expenseTransactionCount: number;
  formatCurrency: (amount: number) => string;
  t: (key: TranslationKey) => string;
}

export function BudgetSummaryCards({
  totalBalance,
  totalIncome,
  totalExpenses,
  netSavings,
  accountCount,
  incomeTransactionCount,
  expenseTransactionCount,
  formatCurrency,
  t,
}: BudgetSummaryCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      <Card className="border-l-4 border-l-blue-500">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">{t("budget.totalBalance")}</CardTitle>
          <DollarSign className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{formatCurrency(totalBalance)}</div>
          <p className="text-xs text-muted-foreground mt-1">
            {accountCount} {accountCount === 1 ? t("budget.account") : t("budget.accounts").toLowerCase()}
          </p>
        </CardContent>
      </Card>

      <Card className="border-l-4 border-l-green-500">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">{t("budget.totalIncome")}</CardTitle>
          <TrendingUp className="h-4 w-4 text-green-600" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-green-600">{formatCurrency(totalIncome)}</div>
          <p className="text-xs text-muted-foreground mt-1">
            {incomeTransactionCount} {t("budget.transactions").toLowerCase()}
          </p>
        </CardContent>
      </Card>

      <Card className="border-l-4 border-l-red-500">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">{t("budget.totalExpenses")}</CardTitle>
          <TrendingDown className="h-4 w-4 text-destructive" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-destructive">{formatCurrency(totalExpenses)}</div>
          <p className="text-xs text-muted-foreground mt-1">
            {expenseTransactionCount} {t("budget.transactions").toLowerCase()}
          </p>
        </CardContent>
      </Card>

      <Card className={`border-l-4 ${netSavings >= 0 ? "border-l-green-500" : "border-l-orange-500"}`}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">{t("budget.netSavings")}</CardTitle>
          <Wallet className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className={`text-2xl font-bold ${netSavings >= 0 ? "text-green-600" : "text-orange-600"}`}>
            {formatCurrency(netSavings)}
          </div>
          <p className={`text-xs mt-1 ${netSavings >= 0 ? "text-green-600" : "text-orange-600"}`}>
            {netSavings >= 0 ? t("budget.netSavings.positive") : t("budget.netSavings.negative")}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
