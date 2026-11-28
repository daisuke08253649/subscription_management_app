"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export interface SettingsActionState {
  success: boolean;
  error?: string;
}

const UNAUTHORIZED_ERROR = "操作できませんでした";
const UNEXPECTED_ERROR =
  "エラーが発生しました。時間をおいて再度お試しください";

// design.md 12章: 0〜365の整数。重複は保存時に除去する
const notifyDaysSchema = z
  .array(z.coerce.number().int().min(0).max(365))
  .max(366);

// 通知先はログイン中のメールアドレス（auth.users.email）に固定し、変更できない（Issue #18）
export interface UpdateSettingsInput {
  notifyDays: number[];
}

const inputSchema = z.object({
  notifyDays: notifyDaysSchema,
});

export async function updateSettings(
  input: UpdateSettingsInput,
): Promise<SettingsActionState> {
  // Server Actionは直接呼び出せるため、引数の形そのものもここで検証する
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: "通知日数の指定が正しくありません" };
  }
  const daysParsed = { data: parsed.data.notifyDays };

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return { success: false, error: UNAUTHORIZED_ERROR };
    }

    const { error } = await supabase
      .from("settings")
      .update({
        notify_days: [...new Set(daysParsed.data)].sort((a, b) => a - b),
      })
      .eq("user_id", user.id)
      .select()
      .single();
    if (error) {
      console.error("[settings]", error);
      return { success: false, error: UNEXPECTED_ERROR };
    }

    return { success: true };
  } catch (error) {
    console.error("[settings] unexpected error", error);
    return { success: false, error: UNEXPECTED_ERROR };
  }
}

// requirements.md F-14: 家計簿リマインド（毎日21時ごろのメール）のON/OFF
const expenseReminderSchema = z.boolean({
  error: "設定の値が正しくありません",
});

export async function updateExpenseReminder(
  enabled: boolean,
): Promise<SettingsActionState> {
  // Server Actionは直接呼び出せるため、引数の型もここで検証する
  const parsed = expenseReminderSchema.safeParse(enabled);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message };
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return { success: false, error: UNAUTHORIZED_ERROR };
    }

    const { error } = await supabase
      .from("settings")
      .update({ expense_reminder_enabled: parsed.data })
      .eq("user_id", user.id)
      .select()
      .single();
    if (error) {
      console.error("[settings]", error);
      return { success: false, error: UNEXPECTED_ERROR };
    }

    return { success: true };
  } catch (error) {
    console.error("[settings] unexpected error", error);
    return { success: false, error: UNEXPECTED_ERROR };
  }
}
