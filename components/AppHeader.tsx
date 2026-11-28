import Link from "next/link";
import { logout } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Section = "subscriptions" | "expenses";

const SECTIONS: { key: Section; label: string; href: string }[] = [
  { key: "subscriptions", label: "サブスク", href: "/" },
  { key: "expenses", label: "家計簿", href: "/expenses" },
];

interface AppHeaderProps {
  /** 表示中の画面。対応する切り替えボタンをグレー（選択中）にする */
  active: Section;
}

/**
 * サブスク画面と家計簿画面で共通のヘッダー（Issue #34）。
 * タイトルの右にサブスク／家計簿の切り替えボタンを置き、表示中の方をグレーにする
 */
export function AppHeader({ active }: AppHeaderProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-heading text-lg font-medium">サブスク管理</h1>
        <nav aria-label="画面の切り替え" className="flex gap-1">
          {SECTIONS.map((section) => {
            const isActive = section.key === active;
            return (
              <Button
                key={section.key}
                asChild
                size="sm"
                variant={isActive ? "secondary" : "outline"}
                className={cn(isActive && "pointer-events-none")}
              >
                <Link
                  href={section.href}
                  aria-current={isActive ? "page" : undefined}
                >
                  {section.label}
                </Link>
              </Button>
            );
          })}
        </nav>
      </div>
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
    </header>
  );
}
