"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export interface ConfirmRequest {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
}

interface ConfirmDialogProps {
  /** 表示する確認内容。null のときは閉じる */
  request: ConfirmRequest | null;
  onClose: () => void;
}

/**
 * 削除・解約の確認ダイアログ（Issue #36）。ブラウザ標準の window.confirm の代わりに使う。
 * 実行ボタンは取り消せない操作であることが分かるよう destructive（赤）で表示する
 */
export function ConfirmDialog({ request, onClose }: ConfirmDialogProps) {
  return (
    <AlertDialog
      open={request !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      {/* 支出のメモは最大200文字のため、横向きのスマホなど低い画面でもボタンが
          画面外に出ないよう、components/ui/dialog.tsx と同じく高さを画面内に収めて
          スクロールさせる */}
      <AlertDialogContent className="max-h-[calc(100%-2rem)] overflow-y-auto">
        <AlertDialogHeader>
          <AlertDialogTitle>{request?.title}</AlertDialogTitle>
          <AlertDialogDescription className="break-words">
            {request?.description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>キャンセル</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={() => request?.onConfirm()}
          >
            {request?.confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
