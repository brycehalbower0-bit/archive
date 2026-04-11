import { TabsContent } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PieChart, LineChart } from "lucide-react";
import {
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
  LineChart as RechartsLineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";

const COLORS = [
  "#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884d8",
  "#82ca9d", "#ffc658", "#ff7300", "#ff6b9d", "#c44569",
];

interface ChartsTabProps {
  categorySpendingData: { name: string; value: number }[];
  categoryIncomeData: { name: string; value: number }[];
  spendingOverTimeData: { date: string; amount: number }[];
  incomeExpenseComparisonData: { date: string; income: number; expenses: number }[];
  chartDateRange: "week" | "month" | "year" | "all";
  setChartDateRange: (v: "week" | "month" | "year" | "all") => void;
  getChartDescription: () => string;
  isMobile: boolean;
  formatCurrency: (amount: number) => string;
  t: (key: string) => string;
}

// Named export kept for static imports; default export for React.lazy
export function ChartsTab({
  categorySpendingData,
  categoryIncomeData,
  spendingOverTimeData,
  incomeExpenseComparisonData,
  chartDateRange,
  setChartDateRange,
  getChartDescription,
  isMobile,
  formatCurrency,
  t,
}: ChartsTabProps) {
  return (
    <TabsContent value="charts" className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Expense Pie Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChart className="h-5 w-5" />
              Expenses by Category
            </CardTitle>
            <CardDescription>Breakdown of expenses by category</CardDescription>
          </CardHeader>
          <CardContent>
            {categorySpendingData.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-[300px] text-center space-y-3">
                <PieChart className="h-12 w-12 text-muted-foreground/50" />
                <div>
                  <p className="font-medium mb-1">No spending data</p>
                  <p className="text-sm text-muted-foreground">
                    Add expense transactions with categories to see spending breakdown
                  </p>
                </div>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <RechartsPieChart>
                  <Pie
                    data={categorySpendingData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) =>
                      isMobile ? `${(percent * 100).toFixed(0)}%` : `${name}: ${(percent * 100).toFixed(0)}%`
                    }
                    outerRadius={isMobile ? 60 : 80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {categorySpendingData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number) => formatCurrency(value)}
                    contentStyle={{ backgroundColor: "hsl(var(--background))", border: "1px solid hsl(var(--border))" }}
                  />
                  {!isMobile && <Legend />}
                </RechartsPieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Income Pie Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChart className="h-5 w-5" />
              Income by Category
            </CardTitle>
            <CardDescription>Breakdown of income by category</CardDescription>
          </CardHeader>
          <CardContent>
            {categoryIncomeData.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-[300px] text-center space-y-3">
                <PieChart className="h-12 w-12 text-muted-foreground/50" />
                <div>
                  <p className="font-medium mb-1">No income data</p>
                  <p className="text-sm text-muted-foreground">
                    Add income transactions with categories to see income breakdown
                  </p>
                </div>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <RechartsPieChart>
                  <Pie
                    data={categoryIncomeData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) =>
                      isMobile ? `${(percent * 100).toFixed(0)}%` : `${name}: ${(percent * 100).toFixed(0)}%`
                    }
                    outerRadius={isMobile ? 60 : 80}
                    fill="#00C49F"
                    dataKey="value"
                  >
                    {categoryIncomeData.map((_, index) => (
                      <Cell key={`income-cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number) => formatCurrency(value)}
                    contentStyle={{ backgroundColor: "hsl(var(--background))", border: "1px solid hsl(var(--border))" }}
                  />
                  {!isMobile && <Legend />}
                </RechartsPieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Expense Over Time Line Chart */}
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <LineChart className="h-5 w-5" />
                  Expenses Over Time
                </CardTitle>
                <CardDescription>{getChartDescription()}</CardDescription>
              </div>
              <Select
                value={chartDateRange}
                onValueChange={(v: "week" | "month" | "year" | "all") => setChartDateRange(v)}
              >
                <SelectTrigger className="w-full sm:w-[140px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="week">{t("budget.filter.lastWeek")}</SelectItem>
                  <SelectItem value="month">{t("budget.filter.lastMonth")}</SelectItem>
                  <SelectItem value="year">{t("budget.filter.lastYear")}</SelectItem>
                  <SelectItem value="all">{t("budget.filter.allTime")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            {spendingOverTimeData.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-[300px] text-center space-y-3">
                <LineChart className="h-12 w-12 text-muted-foreground/50" />
                <div>
                  <p className="font-medium mb-1">No expense data</p>
                  <p className="text-sm text-muted-foreground">
                    Add expense transactions to see spending trends
                  </p>
                </div>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <RechartsLineChart data={spendingOverTimeData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--muted))" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 12 }}
                    tickFormatter={(date) => {
                      const d = new Date(date);
                      return isMobile
                        ? `${d.getMonth() + 1}/${d.getDate()}`
                        : d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
                    }}
                  />
                  <YAxis
                    tick={{ fontSize: 12 }}
                    tickFormatter={(value) => `$${value}`}
                    width={isMobile ? 40 : 60}
                  />
                  <Tooltip
                    formatter={(value: number) => formatCurrency(value)}
                    labelFormatter={(date) =>
                      new Date(date).toLocaleDateString("en-US", {
                        weekday: "short",
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })
                    }
                    contentStyle={{ backgroundColor: "hsl(var(--background))", border: "1px solid hsl(var(--border))" }}
                  />
                  {!isMobile && <Legend />}
                  <Line
                    type="monotone"
                    dataKey="amount"
                    stroke="hsl(var(--destructive))"
                    strokeWidth={2}
                    name="Expenses"
                    dot={{ r: 3 }}
                    activeDot={{ r: 5 }}
                  />
                </RechartsLineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Income vs Expenses Comparison Chart */}
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <LineChart className="h-5 w-5" />
                  Income vs Expenses
                </CardTitle>
                <CardDescription>Compare income and expenses over time</CardDescription>
              </div>
              <Select
                value={chartDateRange}
                onValueChange={(v: "week" | "month" | "year" | "all") => setChartDateRange(v)}
              >
                <SelectTrigger className="w-full sm:w-[140px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="week">{t("budget.filter.lastWeek")}</SelectItem>
                  <SelectItem value="month">{t("budget.filter.lastMonth")}</SelectItem>
                  <SelectItem value="year">{t("budget.filter.lastYear")}</SelectItem>
                  <SelectItem value="all">{t("budget.filter.allTime")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            {incomeExpenseComparisonData.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-[300px] text-center space-y-3">
                <LineChart className="h-12 w-12 text-muted-foreground/50" />
                <div>
                  <p className="font-medium mb-1">No transaction data</p>
                  <p className="text-sm text-muted-foreground">
                    Add income and expense transactions to see comparison trends
                  </p>
                </div>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <RechartsLineChart
                  data={incomeExpenseComparisonData}
                  margin={{ top: 5, right: 10, left: -20, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--muted))" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 12 }}
                    tickFormatter={(date) => {
                      const d = new Date(date);
                      return isMobile
                        ? `${d.getMonth() + 1}/${d.getDate()}`
                        : d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
                    }}
                  />
                  <YAxis
                    tick={{ fontSize: 12 }}
                    tickFormatter={(value) => `$${value}`}
                    width={isMobile ? 40 : 60}
                  />
                  <Tooltip
                    formatter={(value: number, name: string) => {
                      return [formatCurrency(value), name === "income" ? "Income" : "Expenses"];
                    }}
                    labelFormatter={(date) =>
                      new Date(date).toLocaleDateString("en-US", {
                        weekday: "short",
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })
                    }
                    contentStyle={{ backgroundColor: "hsl(var(--background))", border: "1px solid hsl(var(--border))" }}
                  />
                  {!isMobile && <Legend />}
                  <Line
                    type="monotone"
                    dataKey="income"
                    stroke="hsl(142, 71%, 45%)"
                    strokeWidth={2}
                    name="Income"
                    dot={{ r: 3 }}
                    activeDot={{ r: 5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="expenses"
                    stroke="hsl(var(--destructive))"
                    strokeWidth={2}
                    name="Expenses"
                    dot={{ r: 3 }}
                    activeDot={{ r: 5 }}
                  />
                </RechartsLineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>
    </TabsContent>
  );
}

export default ChartsTab;
