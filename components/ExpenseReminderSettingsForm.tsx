"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateExpenseReminder } from "@/actions/settings";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

interface ExpenseReminderSettingsFormProps {
  enabled: boolean;
}

/**
 * 家計簿リマインド（requirements.md F-14）のON/OFF。チェックを切り替えた時点で保存する
 */
export function ExpenseReminderSettingsForm({
  enabled,
}: ExpenseReminderSettingsFormProps) {
  const [checked, setChecked] = useState(enabled);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const id = useId();

  function handleChange(next: boolean) {
    const previous = checked;
    setChecked(next);
    setMessage(null);
    startTransition(async () => {
      const result = await updateExpenseReminder(next);
      if (!result.success) {
        // 保存できなかったら表示を元に戻し、実際の設定と食い違わないようにする
        setChecked(previous);
        setMessage({
          type: "error",
          text: result.error ?? "保存に失敗しました",
        });
        return;
      }
      setMessage({
        type: "success",
        text: next ? "リマインドをONにしました" : "リマインドをOFFにしました",
      });
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <Checkbox
          id={id}
          checked={checked}
          disabled={isPending}
          onCheckedChange={(value) => handleChange(value === true)}
        />
        <Label htmlFor={id} className="font-normal">
          毎日21時ごろ、支出の記録を促すメールを受け取る
        </Label>
      </div>
      <p className="text-sm text-muted-foreground">
        送信先は上の「通知先メールアドレス」（未入力ならログイン中のメールアドレス）です。
      </p>
      {message ? (
        <p
          className={
            message.type === "error"
              ? "text-sm text-destructive"
              : "text-sm text-muted-foreground"
          }
        >
          {message.text}
        </p>
      ) : null}
    </div>
  );
}
