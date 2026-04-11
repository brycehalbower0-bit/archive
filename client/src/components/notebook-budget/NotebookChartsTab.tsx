import { TabsContent } from "@/components/ui/tabs";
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
import { NotebookPanel } from "@/ui/notebook";

const COLORS = [
  "#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884d8",
  "#82ca9d", "#ffc658", "#ff7300", "#ff6b9d", "#c44569",
];

interface NotebookChartsTabProps {
  categorySpendingData: { name: string; value: number }[];
  spendingOverTimeData: { date: string; amount: number }[];
  isMobile: boolean;
  formatCurrency: (amount: number) => string;
}

// Named export kept for static imports; default export for React.lazy
export function NotebookChartsTab({
  categorySpendingData,
  spendingOverTimeData,
  isMobile,
  formatCurrency,
}: NotebookChartsTabProps) {
  return (
    <TabsContent value="charts" className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <NotebookPanel elevation={1} className="nb-pasted">
          <h2 className="text-xl font-bold text-[var(--nb-ink)] mb-4">Expenses by Category</h2>
          {categorySpendingData.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-[300px] text-center space-y-3">
              <PieChart className="h-12 w-12 text-[var(--nb-ink-muted)]/50" />
              <p className="font-medium text-[var(--nb-ink)]">No spending data</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <RechartsPieChart>
                <Pie
                  data={categorySpendingData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {categorySpendingData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number) => formatCurrency(value)}
                  contentStyle={{ backgroundColor: "var(--nb-surface)", border: "1px solid var(--nb-border)" }}
                />
                {!isMobile && <Legend />}
              </RechartsPieChart>
            </ResponsiveContainer>
          )}
        </NotebookPanel>

        <NotebookPanel elevation={1} className="nb-pasted">
          <h2 className="text-xl font-bold text-[var(--nb-ink)] mb-4">Expenses Over Time</h2>
          {spendingOverTimeData.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-[300px] text-center space-y-3">
              <LineChart className="h-12 w-12 text-[var(--nb-ink-muted)]/50" />
              <p className="font-medium text-[var(--nb-ink)]">No expense data</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <RechartsLineChart
                data={spendingOverTimeData}
                margin={{ top: 5, right: 10, left: -20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--nb-border)" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 12, fill: "var(--nb-ink-muted)" }}
                  tickFormatter={(date) => {
                    const d = new Date(date);
                    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
                  }}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: "var(--nb-ink-muted)" }}
                  tickFormatter={(value) => `$${value}`}
                  width={60}
                />
                <Tooltip
                  formatter={(value: number) => formatCurrency(value)}
                  contentStyle={{ backgroundColor: "var(--nb-surface)", border: "1px solid var(--nb-border)" }}
                />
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
        </NotebookPanel>
      </div>
    </TabsContent>
  );
}

export default NotebookChartsTab;
