"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export type Section = "subscriptions" | "expenses";

const SECTIONS: { key: Section; label: string; href: string }[] = [
  { key: "subscriptions", label: "サブスク", href: "/" },
  { key: "expenses", label: "家計簿", href: "/expenses" },
];

/**
 * サブスク／家計簿の切り替えスイッチ（Issue #34）。
 * 角丸のトラックの中で、選択中の側に白いつまみが滑って移動するセグメント型。
 * 画面の移動はリンクで行う（shadcnのToggleGroup/Tabsは画面内の状態切り替え用のため使わない）
 */
export function SectionSwitch() {
  // ヘッダーは2画面共通のレイアウト（app/(main)/layout.tsx）にあり、画面を移動しても
  // 作り直されないため、表示中の画面はURLから判定する（戻る・進むでも正しく追従する）
  const pathname = usePathname();
  const active: Section = pathname.startsWith("/expenses") ? "expenses" : "subscriptions";

  // 押した瞬間につまみを動かすため、遷移の完了を待たずに選択先を覚えておく。
  // 押したときのURLと結び付け、URLが変わったら（遷移完了・戻る等）URLの判定に戻す
  const [pending, setPending] = useState<{ to: Section; from: string } | null>(null);
  const selected = pending !== null && pending.from === pathname ? pending.to : active;
  const selectedIndex = SECTIONS.findIndex((s) => s.key === selected);

  return (
    <nav
      aria-label="画面の切り替え"
      className="relative inline-grid w-56 grid-cols-2 rounded-full bg-muted p-1"
    >
      {/* つまみ（トラックの内側の半分の幅。p-1 の余白を差し引く） */}
      <span
        aria-hidden="true"
        className={cn(
          "absolute top-1 bottom-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-background shadow-sm transition-transform duration-200 ease-out",
          selectedIndex === 1 && "translate-x-full",
        )}
      />
      {SECTIONS.map((section) => {
        const isCurrent = section.key === active;
        const isSelected = section.key === selected;
        return (
          <Link
            key={section.key}
            href={section.href}
            aria-current={isCurrent ? "page" : undefined}
            onClick={() => setPending({ to: section.key, from: pathname })}
            className={cn(
              "relative z-10 rounded-full py-1.5 text-center text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isSelected ? "text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {section.label}
          </Link>
        );
      })}
    </nav>
  );
}
