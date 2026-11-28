"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { deleteExpense } from "@/actions/expenses";
import { ExpenseChart } from "@/components/ExpenseChart";
import {
  ExpenseFormModal,
  type ExpenseItem,
} from "@/components/ExpenseFormModal";
import { Button } from "@/components/ui/button";
import {
  daysInMonth,
  shiftMonth,
  type DailyExpenseTotal,
  type MonthlyExpenseTotal,
} from "@/lib/expenses";

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

function formatYen(value: number): string {
  return `${value.toLocaleString("ja-JP")}円`;
}

function formatMonthLabel(month: string): string {
  const [year, m] = month.split("-");
  return `${year}年${Number(m)}月`;
}

function formatDayLabel(date: string): string {
  const [year, m, d] = date.split("-").map(Number);
  const weekday = WEEKDAYS[new Date(Date.UTC(year, m - 1, d)).getUTCDay()];
  return `${m}/${d}（${weekday}）`;
}

type ModalState =
  | { mode: "closed" }
  | { mode: "create"; defaultDate: string }
  | { mode: "edit"; expense: ExpenseItem };

interface ExpensesPageProps {
  /** 表示中の月（YYYY-MM） */
  month: string;
  /** JSTの今月（YYYY-MM） */
  currentMonth: string;
  /** JSTの今日（YYYY-MM-DD） */
  today: string;
  /** 表示中の月の支出（日付の新しい順） */
  expenses: ExpenseItem[];
  monthTotal: number;
  dailyTotals: DailyExpenseTotal[];
  monthlyTotals: MonthlyExpenseTotal[];
  /** リマインドメールのリンク（?date=）から開いたときの日付 */
  initialFormDate?: string;
}

export function ExpensesPage({
  month,
  currentMonth,
  today,
  expenses,
  monthTotal,
  dailyTotals,
  monthlyTotals,
  initialFormDate,
}: ExpensesPageProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [modal, setModal] = useState<ModalState>(
    initialFormDate
      ? { mode: "create", defaultDate: initialFormDate }
      : { mode: "closed" },
  );
  // 開くたびに増やしてExpenseFormModalを再マウントし、前回のuseActionStateを残さない
  // （SubscriptionsPageのformSessionIdと同じ理由）
  const [formSessionId, setFormSessionId] = useState(0);

  // ?date= はフォームを開くためだけのパラメータ。URLに残すと、再読み込みや
  // 登録後の再表示のたびにフォームが開き直してしまうため取り除く。
  // window.history.replaceStateだと、後のrouter.refresh()でNext.jsのルーターが
  // 保持する元のURL（?date=付き）に戻されてしまうため、router.replaceを使う。
  // 同じページ内の遷移なのでこのコンポーネントの状態（開いているモーダル）は保たれる
  useEffect(() => {
    if (initialFormDate) {
      router.replace(`/expenses?month=${month}`, { scroll: false });
    }
    // 初回表示時のみ
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 今月なら今日、過去の月ならその月の末日を新規登録の初期値にする
  const defaultDate =
    month >= currentMonth ? today : `${month}-${daysInMonth(month)}`;

  function openCreate() {
    setFormSessionId((id) => id + 1);
    setModal({ mode: "create", defaultDate });
  }

  function handleDelete(id: string) {
    if (!window.confirm("この支出を削除します。よろしいですか？")) {
      return;
    }
    startTransition(async () => {
      const result = await deleteExpense(id);
      if (!result.success) {
        window.alert(result.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-10">
      <header>
        <Link
          href="/"
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          ← 一覧に戻る
        </Link>
        <h1 className="font-heading text-lg font-medium">家計簿</h1>
      </header>

      <div className="flex items-center justify-between">
        <Button asChild variant="outline" size="sm">
          <Link href={`/expenses?month=${shiftMonth(month, -1)}`}>← 前月</Link>
        </Button>
        <p className="font-medium">{formatMonthLabel(month)}</p>
        {month < currentMonth ? (
          <Button asChild variant="outline" size="sm">
            <Link href={`/expenses?month=${shiftMonth(month, 1)}`}>翌月 →</Link>
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled>
            翌月 →
          </Button>
        )}
      </div>

      <div className="rounded-lg border p-4">
        <p className="text-sm text-muted-foreground">この月の支出合計</p>
        <p className="text-2xl font-medium tabular-nums">
          {formatYen(monthTotal)}
        </p>
      </div>

      <ExpenseChart
        month={month}
        dailyTotals={dailyTotals}
        monthlyTotals={monthlyTotals}
      />

      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium text-muted-foreground">
          支出の記録（新しい順）
        </h2>
        <Button type="button" size="sm" onClick={openCreate}>
          記録する
        </Button>
      </div>

      {expenses.length === 0 ? (
        <p className="py-12 text-center text-sm text-muted-foreground">
          この月の支出はまだ記録されていません
        </p>
      ) : (
        <ul className="divide-y divide-border">
          {expenses.map((expense) => (
            <li
              key={expense.id}
              className="flex items-center justify-between gap-4 py-3"
            >
              <div className="min-w-0">
                <p className="text-sm text-muted-foreground">
                  {formatDayLabel(expense.spent_on)}
                </p>
                {expense.memo ? (
                  <p className="truncate">{expense.memo}</p>
                ) : null}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <p className="tabular-nums">{formatYen(expense.amount)}</p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isPending}
                  onClick={() => {
                    setFormSessionId((id) => id + 1);
                    setModal({ mode: "edit", expense });
                  }}
                >
                  編集
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isPending}
                  onClick={() => handleDelete(expense.id)}
                >
                  削除
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ExpenseFormModal
        key={formSessionId}
        open={modal.mode !== "closed"}
        onClose={() => setModal({ mode: "closed" })}
        today={today}
        defaultDate={modal.mode === "create" ? modal.defaultDate : defaultDate}
        expense={modal.mode === "edit" ? modal.expense : undefined}
      />
    </div>
  );
}
