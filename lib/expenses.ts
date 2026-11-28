// 家計簿（requirements.md F-12・F-13、design.md 8章「支出推移グラフ」）の集計ロジック。
// 日付はすべて JST の "YYYY-MM-DD" 文字列として扱う（lib/date.ts の getTodayJST と同じ形式）

export interface ExpenseRow {
  spent_on: string;
  amount: number;
}

export interface DailyExpenseTotal {
  /** YYYY-MM-DD */
  date: string;
  total: number;
}

export interface MonthlyExpenseTotal {
  /** YYYY-MM */
  month: string;
  total: number;
}

const MONTH_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/;

/** "YYYY-MM" 形式として正しいか */
export function isValidMonth(value: string): boolean {
  return MONTH_PATTERN.test(value);
}

/** "YYYY-MM" から n か月ずらした "YYYY-MM" を返す */
export function shiftMonth(month: string, offset: number): string {
  const [year, m] = month.split("-").map(Number);
  const index = year * 12 + (m - 1) + offset;
  const newYear = Math.floor(index / 12);
  const newMonth = (index % 12) + 1;
  return `${newYear}-${String(newMonth).padStart(2, "0")}`;
}

/** その月の日数（うるう年を考慮） */
export function daysInMonth(month: string): number {
  const [year, m] = month.split("-").map(Number);
  // Date.UTC の日に0を渡すと前月末日になる
  return new Date(Date.UTC(year, m, 0)).getUTCDate();
}

/**
 * 指定した月の日別合計。支出のない日も0円として、その月の全日を返す。
 * 対象月以外の行は無視する
 */
export function aggregateDailyExpenses(
  rows: ExpenseRow[],
  month: string,
): DailyExpenseTotal[] {
  const totals = new Map<string, number>();
  for (const row of rows) {
    if (row.spent_on.slice(0, 7) !== month) continue;
    totals.set(row.spent_on, (totals.get(row.spent_on) ?? 0) + row.amount);
  }

  const result: DailyExpenseTotal[] = [];
  const days = daysInMonth(month);
  for (let day = 1; day <= days; day += 1) {
    const date = `${month}-${String(day).padStart(2, "0")}`;
    result.push({ date, total: totals.get(date) ?? 0 });
  }
  return result;
}

/**
 * 月別合計。最初に支出を記録した月から max(最後に記録した月, currentMonth) までを、
 * 支出のない月も0円として返す（lib/billing.ts の aggregateMonthlyPayments と同じ埋め方）。
 * 支出が1件もなければ空配列
 */
export function aggregateMonthlyExpenses(
  rows: ExpenseRow[],
  currentMonth: string,
): MonthlyExpenseTotal[] {
  if (rows.length === 0) return [];

  const totals = new Map<string, number>();
  for (const row of rows) {
    const month = row.spent_on.slice(0, 7);
    totals.set(month, (totals.get(month) ?? 0) + row.amount);
  }

  const months = [...totals.keys()].sort();
  const first = months[0];
  const lastRecorded = months[months.length - 1];
  const last = lastRecorded > currentMonth ? lastRecorded : currentMonth;

  const result: MonthlyExpenseTotal[] = [];
  for (let month = first; month <= last; month = shiftMonth(month, 1)) {
    result.push({ month, total: totals.get(month) ?? 0 });
  }
  return result;
}

/** 行の合計金額 */
export function sumExpenses(rows: ExpenseRow[]): number {
  return rows.reduce((sum, row) => sum + row.amount, 0);
}
