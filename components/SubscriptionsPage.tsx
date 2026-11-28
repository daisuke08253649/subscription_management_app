"use client";

import { useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import {
  SubscriptionList,
  type SubscriptionWithCard,
} from "@/components/SubscriptionList";
import { SubscriptionFormModal } from "@/components/SubscriptionFormModal";
import { SubscriptionTotals } from "@/components/SubscriptionTotals";
import { PaymentChart } from "@/components/PaymentChart";
import { Button } from "@/components/ui/button";
import type { MonthlyPayment } from "@/lib/billing";
import type { Tables } from "@/lib/supabase/database.types";

interface SubscriptionsPageProps {
  subscriptions: SubscriptionWithCard[];
  cards: Pick<Tables<"cards">, "id" | "name">[];
  monthlyTotal: number;
  yearlyTotal: number;
  monthlyPayments: MonthlyPayment[];
}

type ModalState =
  | { mode: "closed" }
  | { mode: "create" }
  | { mode: "edit"; subscription: SubscriptionWithCard };

export function SubscriptionsPage({
  subscriptions,
  cards,
  monthlyTotal,
  yearlyTotal,
  monthlyPayments,
}: SubscriptionsPageProps) {
  const [modal, setModal] = useState<ModalState>({ mode: "closed" });
  // モーダルを開くたびに増やし、SubscriptionFormModalのkeyに使う。
  // create時のkeyが常に"new"固定だと、1回目の登録成功でuseActionStateの
  // state.successがtrueのまま残り、2回目の登録成功時にuseEffectの依存配列
  // （state.success）が変化せず発火しない（モーダルが閉じず一覧も更新されない）
  // バグがあったため、開くたびに必ず再マウントさせてstateをリセットする
  const [formSessionId, setFormSessionId] = useState(0);

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-10">
      <AppHeader active="subscriptions" />

      <SubscriptionTotals monthlyTotal={monthlyTotal} yearlyTotal={yearlyTotal} />

      <PaymentChart data={monthlyPayments} />

      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium text-muted-foreground">
          契約中のサブスク（次回請求日順）
        </h2>
        <Button
          type="button"
          size="sm"
          onClick={() => {
            setFormSessionId((id) => id + 1);
            setModal({ mode: "create" });
          }}
        >
          追加
        </Button>
      </div>

      <SubscriptionList
        subscriptions={subscriptions}
        onEdit={(subscription) => {
          setFormSessionId((id) => id + 1);
          setModal({ mode: "edit", subscription });
        }}
      />

      <SubscriptionFormModal
        key={formSessionId}
        open={modal.mode !== "closed"}
        onClose={() => setModal({ mode: "closed" })}
        cards={cards}
        subscription={modal.mode === "edit" ? modal.subscription : undefined}
      />
    </div>
  );
}
