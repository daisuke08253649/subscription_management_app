import { buildCsv } from "@/lib/csv";
import { getTodayJST } from "@/lib/date";
import { fetchAllRows } from "@/lib/supabase/paginate";
import { createClient } from "@/lib/supabase/server";

const HEADERS = ["日付", "金額", "メモ", "登録日時"];

/**
 * 家計簿の支出を表計算用にCSVで書き出す（requirements.md F-7・F-12）。
 * RLSスコープのクライアントのため自ユーザーの行のみ返る。
 * design.md 5章: Cookieセッションを検証し、未ログイン時は401を返す
 */
export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { data: expenses, error } = await fetchAllRows((from, to) =>
    supabase
      .from("expenses")
      .select("spent_on, amount, memo, created_at")
      .order("spent_on", { ascending: true })
      .order("created_at", { ascending: true })
      .order("id", { ascending: true })
      .range(from, to),
  );
  if (error || !expenses) {
    console.error("[export/expenses-csv]", error);
    return new Response("Internal Server Error", { status: 500 });
  }

  const body = buildCsv(
    HEADERS,
    expenses.map((expense) => [
      expense.spent_on,
      expense.amount,
      expense.memo,
      expense.created_at,
    ]),
  );

  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="expenses_${getTodayJST()}.csv"`,
    },
  });
}
