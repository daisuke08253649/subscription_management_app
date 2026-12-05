import { buildCsv } from "@/lib/csv";
import { getTodayJST } from "@/lib/date";
import { fetchAllRows } from "@/lib/supabase/paginate";
import { createClient } from "@/lib/supabase/server";

const HEADERS = ["サービス名", "請求日", "金額", "記録日時"];

/**
 * 支払い履歴を表計算用にCSVで書き出す（requirements.md F-7）。
 * 料金改定後も過去の請求額を手元に残せるようにする。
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

  const { data: history, error } = await fetchAllRows((from, to) =>
    supabase
      .from("payment_history")
      .select("billed_on, amount, created_at, subscriptions(service_name)")
      .order("billed_on", { ascending: true })
      .order("id", { ascending: true })
      .range(from, to),
  );
  if (error || !history) {
    console.error("[export/payment-history-csv]", error);
    return new Response("Internal Server Error", { status: 500 });
  }

  const body = buildCsv(
    HEADERS,
    history.map((row) => [
      row.subscriptions?.service_name ?? null,
      row.billed_on,
      row.amount,
      row.created_at,
    ]),
  );

  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="payment_history_${getTodayJST()}.csv"`,
    },
  });
}
