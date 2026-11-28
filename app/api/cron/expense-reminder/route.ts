import { getTodayJST } from "@/lib/date";
import {
  buildExpenseReminderEmail,
  sendNotificationEmail,
} from "@/lib/notifications";
import { createAdminClient } from "@/lib/supabase/admin";
import { loadAuthEmails, recipientKey } from "@/lib/supabase/auth-emails";
import { fetchAllRows } from "@/lib/supabase/paginate";

export const maxDuration = 60;

type AdminClient = ReturnType<typeof createAdminClient>;

/**
 * 家計簿リマインド（requirements.md F-14、design.md 6.1）。JST 21:00頃に1日1回、
 * リマインドをONにしている利用者へ、支出入力画面へのリンクを送る。
 * Vercel Cronからのみ呼ばれる想定のため、CRON_SECRETで保護する（design.md 5章）
 */
export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");
  // CRON_SECRET未設定時に"Bearer undefined"と一致して誰でも叩けてしまうのを防ぐ
  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    await sendExpenseReminders(createAdminClient(), getTodayJST());
  } catch (error) {
    // design.md 13章: 失敗してもアラートは送らない。リマインドは当日限りの
    // 通知のため、翌日に前日分を追いつき送信することもしない（design.md 6.1）
    console.error("[cron/expense-reminder] unexpected error", error);
  }
  return new Response("OK", { status: 200 });
}

async function sendExpenseReminders(admin: AdminClient, today: string) {
  // APP_URLが無いとメールのリンクが開けないものになるため、送信自体をしない
  const appUrl = process.env.APP_URL;
  if (!appUrl) {
    console.error("[cron/expense-reminder] APP_URL is not set, skipping");
    return;
  }

  const settingsResult = await fetchAllRows((from, to) =>
    admin
      .from("settings")
      .select("user_id, notify_email")
      .eq("expense_reminder_enabled", true)
      .order("user_id", { ascending: true })
      .range(from, to),
  );
  if (settingsResult.error || !settingsResult.data) {
    console.error(
      "[cron/expense-reminder] failed to load settings",
      settingsResult.error,
    );
    return;
  }
  if (settingsResult.data.length === 0) return;

  // 送信前に (user_id, target_date) のログ行を確保する。ユニーク制約により、
  // Cronが重複して呼ばれても（Vercelはbest-effort delivery）確保できたのは
  // 一方だけになり、二重送信しない。既に送信済みの利用者もここで除外される
  const { data: claimed, error: claimError } = await admin
    .from("expense_reminder_logs")
    .upsert(
      settingsResult.data.map((s) => ({ user_id: s.user_id, target_date: today })),
      { onConflict: "user_id,target_date", ignoreDuplicates: true },
    )
    .select("user_id");
  if (claimError || !claimed) {
    console.error("[cron/expense-reminder] failed to claim logs", claimError);
    return;
  }
  if (claimed.length === 0) return;

  const claimedIds = new Set(claimed.map((row) => row.user_id));
  const settings = settingsResult.data.filter((s) => claimedIds.has(s.user_id));

  const authEmails = await loadAuthEmails(
    admin,
    new Set(settings.filter((s) => !s.notify_email).map((s) => s.user_id)),
  );

  // 宛先アドレスごとに集約し、1アドレスにつき1日1通に抑える（通知先の悪用で
  // 複数アカウントから同じ相手へ送らせる攻撃への対策。Issue #18）
  const usersByRecipient = new Map<string, { email: string; userIds: string[] }>();
  const unresolved: string[] = [];
  for (const s of settings) {
    const email = s.notify_email || authEmails.get(s.user_id);
    if (!email) {
      console.error(
        `[cron/expense-reminder] could not resolve email for user ${s.user_id}`,
      );
      unresolved.push(s.user_id);
      continue;
    }
    const key = recipientKey(email);
    const entry = usersByRecipient.get(key) ?? { email, userIds: [] };
    entry.userIds.push(s.user_id);
    usersByRecipient.set(key, entry);
  }
  await releaseClaims(admin, today, unresolved);

  const content = buildExpenseReminderEmail(today, appUrl);
  for (const { email, userIds } of usersByRecipient.values()) {
    try {
      const result = await sendNotificationEmail(email, content);
      if (!result.success) {
        // 送信できなかった分は記録を取り消し、同じ日に再実行されれば送り直せるようにする
        await releaseClaims(admin, today, userIds);
      }
    } catch (error) {
      console.error("[cron/expense-reminder] send failed", error);
      await releaseClaims(admin, today, userIds);
    }
  }
}

// 確保したログ行を取り消す（送信していない利用者を「送信済み」として残さない）
async function releaseClaims(
  admin: AdminClient,
  today: string,
  userIds: string[],
) {
  if (userIds.length === 0) return;
  const { error } = await admin
    .from("expense_reminder_logs")
    .delete()
    .eq("target_date", today)
    .in("user_id", userIds);
  if (error) {
    console.error("[cron/expense-reminder] failed to release claims", error);
  }
}
