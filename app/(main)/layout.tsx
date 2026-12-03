import { AppHeader } from "@/components/AppHeader";

/**
 * サブスク画面（/）と家計簿画面（/expenses）の共通レイアウト（Issue #38）。
 * ヘッダーをここに置くことで、2画面の間を移動してもヘッダーは作り直されずに残り、
 * 下の部分だけが読み込み中の表示（app/(main)/loading.tsx）を経て切り替わる。
 * ルートグループのため URL は変わらない
 */
export default function MainLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-10">
      <AppHeader />
      {children}
    </div>
  );
}
