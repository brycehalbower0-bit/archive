import type { TranslationKey } from "@/lib/i18n";
import { DollarSign, TrendingUp, TrendingDown, Wallet } from "lucide-react";
import { NotebookCard } from "@/ui/notebook";

interface NotebookSummaryCardsProps {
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

export function NotebookSummaryCards({
  totalBalance,
  totalIncome,
  totalExpenses,
  netSavings,
  accountCount,
  incomeTransactionCount,
  expenseTransactionCount,
  formatCurrency,
  t,
}: NotebookSummaryCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <NotebookCard elevation={1} className="nb-pasted border-l-4 border-l-blue-500">
        <div className="p-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium text-[var(--nb-ink)]">{t("budget.totalBalance")}</h3>
            <DollarSign className="h-4 w-4 text-[var(--nb-ink-muted)]" />
          </div>
          <div className="text-2xl font-bold text-[var(--nb-ink)]">{formatCurrency(totalBalance)}</div>
          <p className="text-xs text-[var(--nb-ink-muted)] mt-1">
            {accountCount} {accountCount === 1 ? t("budget.account") : t("budget.accounts").toLowerCase()}
          </p>
        </div>
      </NotebookCard>

      <NotebookCard elevation={1} className="nb-pasted border-l-4 border-l-green-500">
        <div className="p-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium text-[var(--nb-ink)]">{t("budget.totalIncome")}</h3>
            <TrendingUp className="h-4 w-4 text-green-600" />
          </div>
          <div className="text-2xl font-bold text-green-600">{formatCurrency(totalIncome)}</div>
          <p className="text-xs text-[var(--nb-ink-muted)] mt-1">
            {incomeTransactionCount} {t("budget.transactions").toLowerCase()}
          </p>
        </div>
      </NotebookCard>

      <NotebookCard elevation={1} className="nb-pasted border-l-4 border-l-red-500">
        <div className="p-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium text-[var(--nb-ink)]">{t("budget.totalExpenses")}</h3>
            <TrendingDown className="h-4 w-4 text-destructive" />
          </div>
          <div className="text-2xl font-bold text-destructive">{formatCurrency(totalExpenses)}</div>
          <p className="text-xs text-[var(--nb-ink-muted)] mt-1">
            {expenseTransactionCount} {t("budget.transactions").toLowerCase()}
          </p>
        </div>
      </NotebookCard>

      <NotebookCard
        elevation={1}
        className={`nb-pasted border-l-4 ${netSavings >= 0 ? "border-l-green-500" : "border-l-orange-500"}`}
      >
        <div className="p-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium text-[var(--nb-ink)]">{t("budget.netSavings")}</h3>
            <Wallet className="h-4 w-4 text-[var(--nb-ink-muted)]" />
          </div>
          <div className={`text-2xl font-bold ${netSavings >= 0 ? "text-green-600" : "text-orange-600"}`}>
            {formatCurrency(netSavings)}
          </div>
          <p className={`text-xs mt-1 ${netSavings >= 0 ? "text-green-600" : "text-orange-600"}`}>
            {netSavings >= 0 ? t("budget.netSavings.positive") : t("budget.netSavings.negative")}
          </p>
        </div>
      </NotebookCard>
    </div>
  );
}
