import Link from "next/link";
import { logout } from "@/actions/auth";
import { SectionSwitch, type Section } from "@/components/SectionSwitch";
import { Button } from "@/components/ui/button";

interface AppHeaderProps {
  /** 表示中の画面。切り替えスイッチのつまみをこちら側に置く */
  active: Section;
}

/**
 * サブスク画面と家計簿画面で共通のヘッダー（Issue #34）。
 * 1行目にアプリ名と設定・ログアウト、その下にサブスク／家計簿の切り替えスイッチを置く
 */
export function AppHeader({ active }: AppHeaderProps) {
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
      <SectionSwitch active={active} />
    </header>
  );
}
