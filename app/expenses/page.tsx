import { z } from "zod";
import { ExpensesPage } from "@/components/ExpensesPage";
import {
  aggregateDailyExpenses,
  aggregateMonthlyExpenses,
  isValidMonth,
  shiftMonth,
  sumExpenses,
} from "@/lib/expenses";
import { getTodayJST } from "@/lib/date";
import { fetchAllRows } from "@/lib/supabase/paginate";
import { createClient } from "@/lib/supabase/server";

const dateParamSchema = z.iso.date();

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * 家計簿画面（requirements.md F-12・F-13、design.md 9章）。
 * - ?month=YYYY-MM: 表示する月（既定はJSTの今月）
 * - ?date=YYYY-MM-DD: リマインドメール（F-14）のリンクから開いたとき、その日付で入力フォームを開く
 */
export default async function Expenses(props: PageProps<"/expenses">) {
  const searchParams = await props.searchParams;
  const today = getTodayJST();
  const currentMonth = today.slice(0, 7);

  // 未来日は登録できない（actions/expenses.ts）ため、未来の日付はフォームの初期値にしない
  const dateParam = firstParam(searchParams.date);
  const parsedDate = dateParamSchema.safeParse(dateParam);
  const initialFormDate =
    parsedDate.success && parsedDate.data <= today ? parsedDate.data : undefined;

  const monthParam = firstParam(searchParams.month);
  const month =
    monthParam !== undefined && isValidMonth(monthParam)
      ? monthParam
      : (initialFormDate?.slice(0, 7) ?? currentMonth);

  const supabase = await createClient();
  // 1ユーザー最大20,000件のため、どちらもmax_rows（1000件）ずつ取得する
  const [monthResult, allResult] = await Promise.all([
    fetchAllRows((from, to) =>
      supabase
        .from("expenses")
        .select("id, spent_on, amount, memo")
        .gte("spent_on", `${month}-01`)
        .lt("spent_on", `${shiftMonth(month, 1)}-01`)
        .order("spent_on", { ascending: false })
        .order("created_at", { ascending: false })
        .order("id", { ascending: true })
        .range(from, to),
    ),
    // 月別グラフ用の全期間
    fetchAllRows((from, to) =>
      supabase
        .from("expenses")
        .select("spent_on, amount")
        .order("spent_on", { ascending: true })
        .order("id", { ascending: true })
        .range(from, to),
    ),
  ]);

  // data ?? []で握りつぶすと、取得失敗を「支出0件」と誤認させてしまう
  if (
    monthResult.error ||
    !monthResult.data ||
    allResult.error ||
    !allResult.data
  ) {
    console.error(
      "[expenses/page] failed to load data",
      monthResult.error,
      allResult.error,
    );
    return (
      <div className="flex flex-1 items-center justify-center">
        <p className="text-sm text-destructive">
          データの取得に失敗しました。時間をおいて再度お試しください
        </p>
      </div>
    );
  }

  return (
    <ExpensesPage
      month={month}
      currentMonth={currentMonth}
      today={today}
      expenses={monthResult.data}
      monthTotal={sumExpenses(monthResult.data)}
      // 今月は明日以降を「0円」と誤読させないよう、今日までで線を止める
      dailyTotals={aggregateDailyExpenses(monthResult.data, month).filter(
        (day) => day.date <= today,
      )}
      monthlyTotals={aggregateMonthlyExpenses(allResult.data, currentMonth)}
      initialFormDate={initialFormDate}
    />
  );
}
