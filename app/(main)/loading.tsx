import { Skeleton } from "@/components/ui/skeleton";

/**
 * サブスク画面と家計簿画面の間を移動している間の表示（Issue #38）。
 * ヘッダーは共通レイアウト（app/(main)/layout.tsx）に残したまま、その下の部分だけを
 * スケルトンにする。中身に置き換わったときに画面がずれないよう、合計欄・グラフ・一覧に
 * 近い位置と大きさにしている。
 * 設定画面・ログイン画面への移動では、画面全体のスケルトン（app/loading.tsx）が使われる
 */
export default function Loading() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="読み込み中">
      <Skeleton className="h-20 w-full rounded-xl" />

      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-48 w-full" />
      </div>

      <div className="flex flex-col gap-4">
        <Skeleton className="h-4 w-48" />
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    </div>
  );
}
