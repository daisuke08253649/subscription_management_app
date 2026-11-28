import type { createAdminClient } from "./admin";

type AdminClient = ReturnType<typeof createAdminClient>;

/**
 * 指定した利用者の auth.users.email をまとめて取得する（design.md 3章: 通知先の既定）。
 * 利用者ごとに問い合わせず管理APIの一覧取得（1回で最大1000件）を使い、
 * 必要な利用者が全員見つかるか、最後のページに達するまで続ける。
 * 日次バッチ（/api/cron/daily）と家計簿リマインド（/api/cron/expense-reminder）で共用する
 */
export async function loadAuthEmails(
  admin: AdminClient,
  userIds: Set<string>,
): Promise<Map<string, string>> {
  const found = new Map<string, string>();
  if (userIds.size === 0) return found;

  const perPage = 1000;
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage });
    if (error) {
      console.error("[auth-emails] failed to list auth users", error);
      break;
    }
    for (const user of data.users) {
      if (user.email && userIds.has(user.id)) found.set(user.id, user.email);
    }
    if (found.size >= userIds.size || data.users.length < perPage) break;
  }
  return found;
}

/**
 * 宛先アドレスの集約キー。ローカル部は大文字小文字を区別する実装があるため保持し、
 * ドメインのみ小文字化する（Owner@とowner@を同一視すると別人の通知内容が混ざる）
 */
export function recipientKey(email: string): string {
  const at = email.lastIndexOf("@");
  return email.slice(0, at + 1) + email.slice(at + 1).toLowerCase();
}
