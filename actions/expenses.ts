"use server";

import { z } from "zod";
import { getTodayJST } from "@/lib/date";
import { createClient } from "@/lib/supabase/server";

export interface ExpenseActionState {
  success: boolean;
  error?: string;
}

const UNAUTHORIZED_ERROR = "操作できませんでした";
const UNEXPECTED_ERROR =
  "エラーが発生しました。時間をおいて再度お試しください";

// DBのCHECK制約（expenses_spent_on_check）と同じ下限
const MIN_SPENT_ON = "2000-01-01";

function emptyToUndefined(
  value: FormDataEntryValue | null,
): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
}

const expenseIdSchema = z.uuid({ error: "不正なIDです" });

// design.md 12章「支出（家計簿）登録・編集フォーム」
const expenseInputSchema = z.object({
  spent_on: z.iso
    .date({ error: "有効な日付を入力してください" })
    .refine((value) => value >= MIN_SPENT_ON, {
      message: "日付は2000年1月1日以降で入力してください",
    }),
  amount: z.coerce
    .number({ error: "金額を入力してください" })
    .int({ error: "金額は整数で入力してください" })
    .min(1, { error: "金額は1円以上で入力してください" })
    .max(100_000_000, { error: "金額は1億円以下で入力してください" }),
  memo: z
    .string()
    .max(200, { error: "メモは200文字以内で入力してください" })
    .optional(),
});

function parseExpenseInput(formData: FormData) {
  return expenseInputSchema.safeParse({
    spent_on: emptyToUndefined(formData.get("spent_on")),
    amount: emptyToUndefined(formData.get("amount")),
    memo: emptyToUndefined(formData.get("memo")),
  });
}

// 未来日は記録できない（design.md 12章）。「今日」はJSTで判定する（design.md 2章）
function validateNotFuture(spentOn: string): string | undefined {
  if (spentOn > getTodayJST()) {
    return "未来の日付は登録できません";
  }
  return undefined;
}

// design.md 13章: DB制約違反は意味のあるメッセージに変換して返す
function toExpenseError(error: { code?: string; message: string }): string {
  console.error("[expenses]", error);
  if (error.code === "P0007") {
    return "登録できる支出の上限に達しています";
  }
  if (error.code === "PGRST116") {
    return "支出が見つかりませんでした";
  }
  if (error.code === "23514") {
    return "入力内容が正しくありません";
  }
  return UNEXPECTED_ERROR;
}

export async function createExpense(
  _prevState: ExpenseActionState,
  formData: FormData,
): Promise<ExpenseActionState> {
  const parsed = parseExpenseInput(formData);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message };
  }
  const futureError = validateNotFuture(parsed.data.spent_on);
  if (futureError) {
    return { success: false, error: futureError };
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return { success: false, error: UNAUTHORIZED_ERROR };
    }

    const { error } = await supabase.from("expenses").insert({
      user_id: user.id,
      spent_on: parsed.data.spent_on,
      amount: parsed.data.amount,
      memo: parsed.data.memo ?? null,
    });
    if (error) {
      return { success: false, error: toExpenseError(error) };
    }

    return { success: true };
  } catch (error) {
    console.error("[expenses] unexpected error", error);
    return { success: false, error: UNEXPECTED_ERROR };
  }
}

export async function updateExpense(
  _prevState: ExpenseActionState,
  formData: FormData,
): Promise<ExpenseActionState> {
  const idParsed = expenseIdSchema.safeParse(formData.get("id"));
  if (!idParsed.success) {
    return { success: false, error: idParsed.error.issues[0].message };
  }
  const parsed = parseExpenseInput(formData);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message };
  }
  const futureError = validateNotFuture(parsed.data.spent_on);
  if (futureError) {
    return { success: false, error: futureError };
  }

  try {
    const supabase = await createClient();
    // .select().single()を付けないと、RLSで対象0件（他人のidや不正なid）でも
    // エラーにならず更新できたかのように見えてしまう（PostgRESTの既知の挙動）
    const { error } = await supabase
      .from("expenses")
      .update({
        spent_on: parsed.data.spent_on,
        amount: parsed.data.amount,
        memo: parsed.data.memo ?? null,
      })
      .eq("id", idParsed.data)
      .select()
      .single();
    if (error) {
      return { success: false, error: toExpenseError(error) };
    }

    return { success: true };
  } catch (error) {
    console.error("[expenses] unexpected error", error);
    return { success: false, error: UNEXPECTED_ERROR };
  }
}

export async function deleteExpense(
  expenseId: string,
): Promise<ExpenseActionState> {
  const idParsed = expenseIdSchema.safeParse(expenseId);
  if (!idParsed.success) {
    return { success: false, error: idParsed.error.issues[0].message };
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from("expenses")
      .delete()
      .eq("id", idParsed.data)
      .select()
      .single();
    if (error) {
      return { success: false, error: toExpenseError(error) };
    }

    return { success: true };
  } catch (error) {
    console.error("[expenses] unexpected error", error);
    return { success: false, error: UNEXPECTED_ERROR };
  }
}
