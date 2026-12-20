"use client";

import { EllipsisVerticalIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface RowAction {
  label: string;
  /** 選択したときの処理。href と同時には指定しない */
  onSelect?: () => void;
  /** 指定すると、リンクとして新しいタブで開く（解約ページなど） */
  href?: string;
  /** 削除などの取り消せない操作。赤で表示する */
  destructive?: boolean;
  /** この項目の前に区切り線を入れる */
  separatorBefore?: boolean;
}

interface RowActionsMenuProps {
  /** スクリーンリーダー向けのボタン名（例: 「Netflixの操作」） */
  label: string;
  actions: RowAction[];
  disabled?: boolean;
}

/**
 * 一覧の各行の操作（編集・削除など）をまとめる三点ボタン（︙）のメニュー（Issue #49）。
 * サブスク一覧・支出一覧・カード一覧で共用する
 */
export function RowActionsMenu({ label, actions, disabled }: RowActionsMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={label}
          disabled={disabled}
        >
          <EllipsisVerticalIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {actions.map((action) => (
          <div key={action.label}>
            {action.separatorBefore ? <DropdownMenuSeparator /> : null}
            {action.href ? (
              <DropdownMenuItem asChild>
                <a href={action.href} target="_blank" rel="noopener noreferrer">
                  {action.label}
                </a>
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem
                variant={action.destructive ? "destructive" : "default"}
                onSelect={() => action.onSelect?.()}
              >
                {action.label}
              </DropdownMenuItem>
            )}
          </div>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
