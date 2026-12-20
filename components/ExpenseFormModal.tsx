"use client";

import { startTransition, useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  createExpense,
  updateExpense,
  type ExpenseActionState,
} from "@/actions/expenses";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export interface ExpenseItem {
  id: string;
  spent_on: string;
  amount: number;
  memo: string | null;
}

interface ExpenseFormModalProps {
  open: boolean;
  onClose: () => void;
  /** JSTの今日（YYYY-MM-DD）。日付入力の上限に使う */
  today: string;
  /** 新規登録時の日付の初期値 */
  defaultDate: string;
  expense?: ExpenseItem;
}

const initialState: ExpenseActionState = { success: false };

export function ExpenseFormModal({
  open,
  onClose,
  today,
  defaultDate,
  expense,
}: ExpenseFormModalProps) {
  const router = useRouter();
  const isEdit = expense !== undefined;
  const [state, formAction, isPending] = useActionState(
    isEdit ? updateExpense : createExpense,
    initialState,
  );

  useEffect(() => {
    if (state.success) {
      router.refresh();
      onClose();
    }
    // onCloseはモーダルの開閉のたびに新しい関数参照になりうるため依存配列に含めない
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.success, router]);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        // 送信中に閉じるとアンマウントされ、成功後のrouter.refresh()が呼ばれない
        // （SubscriptionFormModalと同じ理由）
        if (!next && isPending) {
          return;
        }
        if (!next) {
          onClose();
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? "支出を編集" : "支出を記録"}</DialogTitle>
        </DialogHeader>
        {/* <form action={...}>だとReact 19がアクション完了後に入力欄を初期値へ戻し、
            バリデーションエラーで入力が消えるため、onSubmitで呼び出す
            （SubscriptionFormModalと同じ対応） */}
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const formData = new FormData(event.currentTarget);
            startTransition(() => formAction(formData));
          }}
          className="flex flex-col gap-4"
        >
          {isEdit ? <input type="hidden" name="id" value={expense.id} /> : null}

          {/* 狭い画面（スマホ）では、日付入力欄が列の幅に収まらず金額欄に重なるため縦に並べる。
              横に並べるのは sm 以上。列の中身が幅を押し広げないよう min-w-0 も付ける */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex min-w-0 flex-col gap-2">
              <Label htmlFor="spent_on">日付</Label>
              <Input
                id="spent_on"
                name="spent_on"
                type="date"
                min="2000-01-01"
                max={today}
                defaultValue={expense?.spent_on ?? defaultDate}
                required
              />
            </div>
            <div className="flex min-w-0 flex-col gap-2">
              <Label htmlFor="amount">金額（円）</Label>
              <Input
                id="amount"
                name="amount"
                type="number"
                inputMode="numeric"
                min={1}
                max={100000000}
                step={1}
                defaultValue={expense?.amount}
                required
                autoFocus
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="memo">メモ（任意）</Label>
            <Textarea
              id="memo"
              name="memo"
              maxLength={200}
              placeholder="例: 昼食、日用品"
              defaultValue={expense?.memo ?? undefined}
            />
          </div>

          {state.error ? (
            <p className="text-sm text-destructive">{state.error}</p>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isPending}
            >
              キャンセル
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "保存中..." : "保存"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
