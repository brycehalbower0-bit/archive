import "./BudgetSummaryCards.css";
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
    <div className="budget-summary-cards">
      <Card className="budget-summary-cards__card--blue">
        <CardHeader className="budget-summary-cards__card-header">
          <CardTitle className="budget-summary-cards__card-title">{t("budget.totalBalance")}</CardTitle>
          <DollarSign className="budget-summary-cards__card-icon" />
        </CardHeader>
        <CardContent>
          <div className="budget-summary-cards__value">{formatCurrency(totalBalance)}</div>
          <p className="budget-summary-cards__meta">
            {accountCount} {accountCount === 1 ? t("budget.account") : t("budget.accounts").toLowerCase()}
          </p>
        </CardContent>
      </Card>

      <Card className="budget-summary-cards__card--green">
        <CardHeader className="budget-summary-cards__card-header">
          <CardTitle className="budget-summary-cards__card-title">{t("budget.totalIncome")}</CardTitle>
          <TrendingUp className="budget-summary-cards__card-icon--green" />
        </CardHeader>
        <CardContent>
          <div className="budget-summary-cards__value--green">{formatCurrency(totalIncome)}</div>
          <p className="budget-summary-cards__meta">
            {incomeTransactionCount} {t("budget.transactions").toLowerCase()}
          </p>
        </CardContent>
      </Card>

      <Card className="budget-summary-cards__card--red">
        <CardHeader className="budget-summary-cards__card-header">
          <CardTitle className="budget-summary-cards__card-title">{t("budget.totalExpenses")}</CardTitle>
          <TrendingDown className="budget-summary-cards__card-icon--destructive" />
        </CardHeader>
        <CardContent>
          <div className="budget-summary-cards__value--destructive">{formatCurrency(totalExpenses)}</div>
          <p className="budget-summary-cards__meta">
            {expenseTransactionCount} {t("budget.transactions").toLowerCase()}
          </p>
        </CardContent>
      </Card>

      <Card className={netSavings >= 0 ? "budget-summary-cards__card--savings-positive" : "budget-summary-cards__card--savings-negative"}>
        <CardHeader className="budget-summary-cards__card-header">
          <CardTitle className="budget-summary-cards__card-title">{t("budget.netSavings")}</CardTitle>
          <Wallet className="budget-summary-cards__card-icon" />
        </CardHeader>
        <CardContent>
          <div className={netSavings >= 0 ? "budget-summary-cards__value--savings-positive" : "budget-summary-cards__value--savings-negative"}>
            {formatCurrency(netSavings)}
          </div>
          <p className={netSavings >= 0 ? "budget-summary-cards__meta--savings-positive" : "budget-summary-cards__meta--savings-negative"}>
            {netSavings >= 0 ? t("budget.netSavings.positive") : t("budget.netSavings.negative")}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
