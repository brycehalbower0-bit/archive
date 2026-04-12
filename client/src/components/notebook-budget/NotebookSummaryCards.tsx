import "./NotebookSummaryCards.css";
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
    <div className="nb-summary-cards">
      <NotebookCard elevation={1} className="nb-pasted nb-summary-cards__card--blue">
        <div className="nb-summary-cards__card-inner">
          <div className="nb-summary-cards__card-header">
            <h3 className="nb-summary-cards__card-title">{t("budget.totalBalance")}</h3>
            <DollarSign className="nb-summary-cards__icon" />
          </div>
          <div className="nb-summary-cards__value">{formatCurrency(totalBalance)}</div>
          <p className="nb-summary-cards__meta">
            {accountCount} {accountCount === 1 ? t("budget.account") : t("budget.accounts").toLowerCase()}
          </p>
        </div>
      </NotebookCard>

      <NotebookCard elevation={1} className="nb-pasted nb-summary-cards__card--green">
        <div className="nb-summary-cards__card-inner">
          <div className="nb-summary-cards__card-header">
            <h3 className="nb-summary-cards__card-title">{t("budget.totalIncome")}</h3>
            <TrendingUp className="nb-summary-cards__icon--green" />
          </div>
          <div className="nb-summary-cards__value--green">{formatCurrency(totalIncome)}</div>
          <p className="nb-summary-cards__meta">
            {incomeTransactionCount} {t("budget.transactions").toLowerCase()}
          </p>
        </div>
      </NotebookCard>

      <NotebookCard elevation={1} className="nb-pasted nb-summary-cards__card--red">
        <div className="nb-summary-cards__card-inner">
          <div className="nb-summary-cards__card-header">
            <h3 className="nb-summary-cards__card-title">{t("budget.totalExpenses")}</h3>
            <TrendingDown className="nb-summary-cards__icon--destructive" />
          </div>
          <div className="nb-summary-cards__value--destructive">{formatCurrency(totalExpenses)}</div>
          <p className="nb-summary-cards__meta">
            {expenseTransactionCount} {t("budget.transactions").toLowerCase()}
          </p>
        </div>
      </NotebookCard>

      <NotebookCard
        elevation={1}
        className={`nb-pasted ${netSavings >= 0 ? "nb-summary-cards__card--savings-positive" : "nb-summary-cards__card--savings-negative"}`}
      >
        <div className="nb-summary-cards__card-inner">
          <div className="nb-summary-cards__card-header">
            <h3 className="nb-summary-cards__card-title">{t("budget.netSavings")}</h3>
            <Wallet className="nb-summary-cards__icon" />
          </div>
          <div className={netSavings >= 0 ? "nb-summary-cards__value--savings-positive" : "nb-summary-cards__value--savings-negative"}>
            {formatCurrency(netSavings)}
          </div>
          <p className={netSavings >= 0 ? "nb-summary-cards__meta--savings-positive" : "nb-summary-cards__meta--savings-negative"}>
            {netSavings >= 0 ? t("budget.netSavings.positive") : t("budget.netSavings.negative")}
          </p>
        </div>
      </NotebookCard>
    </div>
  );
}
