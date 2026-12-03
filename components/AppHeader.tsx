import Link from "next/link";
import { logout } from "@/actions/auth";
import { SectionSwitch } from "@/components/SectionSwitch";
import { Button } from "@/components/ui/button";

/**
 * サブスク画面と家計簿画面で共通のヘッダー（Issue #34）。
 * 1行目にアプリ名と設定・ログアウト、その下にサブスク／家計簿の切り替えスイッチを置く。
 * app/(main)/layout.tsx から表示し、画面を移動しても作り直されない
 */
export function AppHeader() {
  return (
    <header className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h1 className="font-heading text-lg font-medium">サブスク管理</h1>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/settings">設定</Link>
          </Button>
          <form action={logout}>
            <Button type="submit" variant="outline" size="sm">
              ログアウト
            </Button>
          </form>
        </div>
      </div>
      <SectionSwitch />
    </header>
  );
}
