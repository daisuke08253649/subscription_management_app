import { Skeleton } from "@/components/ui/skeleton";

/**
 * 画面を移動している間の表示（Issue #38）。
 * データを毎回取りに行く画面は、loading.tsx が無いとサーバーの応答まで画面が
 * まったく変わらず、遅く感じる。押した直後にこのスケルトンを出し、先読みも効かせる。
 * ヘッダーだけ残ると違和感があるため、ヘッダーも含めた画面全体をスケルトンにする。
 * 各ブロックは、中身に置き換わったときに画面がずれないよう、実際の画面に近い
 * 位置と大きさにしている（AppHeader・SectionSwitch・合計欄・グラフ・一覧）
 */
export default function Loading() {
  return (
    <div
      className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-10"
      aria-busy="true"
      aria-label="読み込み中"
    >
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-7 w-32" />
          <div className="flex gap-2">
            <Skeleton className="h-7 w-12" />
            <Skeleton className="h-7 w-20" />
          </div>
        </div>
        <Skeleton className="h-9 w-56 rounded-full" />
      </div>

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
