"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { cancelSubscription, deleteSubscription } from "@/actions/subscriptions";
import { ConfirmDialog, type ConfirmRequest } from "@/components/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { getTodayJST } from "@/lib/date";
import type { Tables } from "@/lib/supabase/database.types";

export type SubscriptionWithCard = Tables<"subscriptions"> & {
  cards: Pick<Tables<"cards">, "id" | "name"> | null;
};

interface SubscriptionListProps {
  subscriptions: SubscriptionWithCard[];
  onEdit: (subscription: SubscriptionWithCard) => void;
}

// 入力時にhttp(s)を検証しているが、DBに直接入った値でjavascript:等が
// リンクにならないよう表示側でも確認する
function isHttpUrl(value: string | null): value is string {
  return value !== null && /^https?:\/\//.test(value);
}

function formatYen(amount: number): string {
  return `${amount.toLocaleString("ja-JP")}円`;
}

function formatBillingDate(dateStr: string): string {
  const [year, month, day] = dateStr.split("-");
  // custom_daysは最大3650日（約10年）先まで許容するため、年が今年と異なる
  // 場合は年も表示しないと「1月1日」が2027年か2028年か区別できなくなる
  const currentYear = getTodayJST().split("-")[0];
  const yearPrefix = year === currentYear ? "" : `${Number(year)}年`;
  return `${yearPrefix}${Number(month)}月${Number(day)}日`;
}

function formatCycle(sub: Pick<Tables<"subscriptions">, "cycle" | "cycle_days">): string {
  switch (sub.cycle) {
    case "monthly":
      return "月額";
    case "yearly":
      return "年額";
    case "weekly":
      return "週額";
    case "custom_days":
      return `${sub.cycle_days}日ごと`;
  }
}

export function SubscriptionList({
  subscriptions,
  onEdit,
}: SubscriptionListProps) {
  const [isPending, startTransition] = useTransition();
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const router = useRouter();

  if (subscriptions.length === 0) {
    return (
      <p className="py-12 text-center text-sm text-muted-foreground">
        登録中のサブスクはありません
      </p>
    );
  }

  // 解約すると一覧（status=activeのみ表示）から消え、現時点では復元UIも
  // 無いため、誤操作での解約を防ぐ確認を挟む（Issue #36: アプリ内のダイアログで確認）
  function requestCancel(sub: SubscriptionWithCard) {
    setConfirm({
      title: "サブスクを解約しますか？",
      description: `「${sub.service_name}」を解約済みにし、一覧から外します。`,
      confirmLabel: "解約する",
      onConfirm: () => runCancel(sub.id),
    });
  }

  function runCancel(id: string) {
    startTransition(async () => {
      const result = await cancelSubscription(id);
      if (!result.success) {
        window.alert(result.error);
        return;
      }
      router.refresh();
    });
  }

  function requestDelete(sub: SubscriptionWithCard) {
    setConfirm({
      title: "サブスクを削除しますか？",
      description: `「${sub.service_name}」を削除します。支払い履歴も削除され、元に戻せません。`,
      confirmLabel: "削除する",
      onConfirm: () => runDelete(sub.id),
    });
  }

  function runDelete(id: string) {
    startTransition(async () => {
      const result = await deleteSubscription(id);
      if (!result.success) {
        window.alert(result.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <>
      <ul className="divide-y divide-border">
        {subscriptions.map((sub) => (
          <li key={sub.id} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="flex items-center gap-2 font-medium">
                <span className="truncate">{sub.service_name}</span>
                {sub.is_trial ? (
                  <span className="shrink-0 rounded-md bg-muted px-1.5 py-0.5 text-xs font-normal text-muted-foreground">
                    トライアル中
                  </span>
                ) : null}
              </p>
              <p className="text-sm text-muted-foreground">
                {formatCycle(sub)}・次回請求 {formatBillingDate(sub.next_billing_date)}
                {sub.cards ? `・${sub.cards.name}` : ""}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <p className="tabular-nums">{formatYen(sub.amount)}</p>
              <div className="flex flex-wrap gap-1">
                {isHttpUrl(sub.cancel_url) ? (
                  <Button asChild variant="ghost" size="sm">
                    <a href={sub.cancel_url} target="_blank" rel="noopener noreferrer">
                      解約ページ
                    </a>
                  </Button>
                ) : null}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isPending}
                  onClick={() => onEdit(sub)}
                >
                  編集
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isPending}
                  onClick={() => requestCancel(sub)}
                >
                  解約
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isPending}
                  onClick={() => requestDelete(sub)}
                >
                  削除
                </Button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <ConfirmDialog request={confirm} onClose={() => setConfirm(null)} />
    </>
  );
}
