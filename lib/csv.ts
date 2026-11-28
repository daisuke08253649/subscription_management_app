// 表計算ソフト向けCSVの組み立て（requirements.md F-7）。
// サブスク用（/api/export/csv）と支出用（/api/export/expenses-csv）で共用する

// =, +, -, @で始まる値はExcel等で数式として解釈されうる（CSVインジェクション）。
// 先頭にシングルクォートを付与し、文字列として開かれるようにする
// https://community.owasp.org/attacks/CSV_Injection
function neutralizeFormula(text: string): string {
  return /^[=+\-@]/.test(text) ? `'${text}` : text;
}

// カンマ・改行・ダブルクォートを含む場合のみクォートする
export function csvField(value: string | number | null): string {
  const text = neutralizeFormula(value === null ? "" : String(value));
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/**
 * ヘッダーと行からCSV本文を作る。Excelでの文字化けを防ぐためUTF-8 BOMを付け、
 * 改行はCRLFにする
 */
export function buildCsv(
  headers: string[],
  rows: (string | number | null)[][],
): string {
  const lines = [headers, ...rows].map((row) => row.map(csvField).join(","));
  return "﻿" + lines.join("\r\n");
}
