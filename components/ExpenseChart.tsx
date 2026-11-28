"use client";

import { useState } from "react";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import type { DailyExpenseTotal, MonthlyExpenseTotal } from "@/lib/expenses";

const chartConfig = {
  total: { label: "支出", color: "var(--foreground)" },
} satisfies ChartConfig;

type ChartMode = "daily" | "monthly";

interface ChartPoint {
  key: string;
  total: number;
}

function formatYen(value: number): string {
  return `${value.toLocaleString("ja-JP")}円`;
}

function formatDateLabel(date: string): string {
  const [, m, d] = date.split("-");
  return `${Number(m)}月${Number(d)}日`;
}

function formatMonthLabel(month: string): string {
  const [year, m] = month.split("-");
  return `${year}年${Number(m)}月`;
}

interface ExpenseChartProps {
  /** 表示中の月（YYYY-MM） */
  month: string;
  dailyTotals: DailyExpenseTotal[];
  monthlyTotals: MonthlyExpenseTotal[];
}

/**
 * 支出の推移（design.md 8章「支出推移グラフ」）。日別／月別を切り替え、常に線は1本
 */
export function ExpenseChart({
  month,
  dailyTotals,
  monthlyTotals,
}: ExpenseChartProps) {
  const [mode, setMode] = useState<ChartMode>("daily");

  const points: ChartPoint[] =
    mode === "daily"
      ? dailyTotals.map((d) => ({ key: d.date, total: d.total }))
      : monthlyTotals.map((m) => ({ key: m.month, total: m.total }));

  const hasData =
    mode === "daily"
      ? dailyTotals.some((d) => d.total > 0)
      : monthlyTotals.length > 0;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium text-muted-foreground">
          {mode === "daily"
            ? `${formatMonthLabel(month)}の日ごとの支出`
            : "月ごとの支出の推移"}
        </h2>
        <div className="flex gap-1" role="group" aria-label="グラフの表示単位">
          <Button
            type="button"
            size="sm"
            variant={mode === "daily" ? "default" : "outline"}
            aria-pressed={mode === "daily"}
            onClick={() => setMode("daily")}
          >
            日別
          </Button>
          <Button
            type="button"
            size="sm"
            variant={mode === "monthly" ? "default" : "outline"}
            aria-pressed={mode === "monthly"}
            onClick={() => setMode("monthly")}
          >
            月別
          </Button>
        </div>
      </div>

      {hasData ? (
        <ChartContainer config={chartConfig} className="h-48 w-full">
          <LineChart data={points} margin={{ left: 8, right: 16, top: 8 }}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="key"
              tickLine={false}
              axisLine={false}
              minTickGap={8}
              tickFormatter={(value: string) =>
                mode === "daily"
                  ? String(Number(value.split("-")[2]))
                  : `${Number(value.split("-")[1])}月`
              }
            />
            <YAxis
              width={64}
              tickLine={false}
              axisLine={false}
              tickFormatter={(value: number) => value.toLocaleString("ja-JP")}
            />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  labelFormatter={(_, payload) => {
                    const key = String(payload?.[0]?.payload?.key ?? "");
                    return mode === "daily"
                      ? formatDateLabel(key)
                      : formatMonthLabel(key);
                  }}
                  formatter={(value) => formatYen(Number(value))}
                />
              }
            />
            <Line
              dataKey="total"
              type="linear"
              stroke="var(--color-total)"
              strokeWidth={2}
              // 日別は点が多いため線のみ。ただし月初（今日までで1日分しかない）は
              // 線分にならず何も見えなくなるため、点が1つのときは常に点を描く
              dot={
                mode === "monthly" || points.length === 1
                  ? { r: 3, fill: "var(--color-total)" }
                  : false
              }
              isAnimationActive={false}
            />
          </LineChart>
        </ChartContainer>
      ) : null}
      {hasData && mode === "monthly" && monthlyTotals.length === 1 ? (
        <p className="text-xs text-muted-foreground">
          来月以降に推移の線が伸びていきます
        </p>
      ) : null}
      {hasData ? null : (
        <p className="py-6 text-center text-sm text-muted-foreground">
          {mode === "daily"
            ? "この月の支出はまだ記録されていません"
            : "支出はまだ記録されていません"}
        </p>
      )}
    </div>
  );
}
