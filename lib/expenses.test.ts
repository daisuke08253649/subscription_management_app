import { describe, expect, it } from "vitest";
import {
  aggregateDailyExpenses,
  aggregateMonthlyExpenses,
  daysInMonth,
  isValidMonth,
  shiftMonth,
  sumExpenses,
} from "./expenses";

describe("isValidMonth", () => {
  it("YYYY-MM形式を受け付ける", () => {
    expect(isValidMonth("2026-11")).toBe(true);
    expect(isValidMonth("2026-01")).toBe(true);
  });

  it("不正な形式・月を拒否する", () => {
    expect(isValidMonth("2026-13")).toBe(false);
    expect(isValidMonth("2026-00")).toBe(false);
    expect(isValidMonth("2026-1")).toBe(false);
    expect(isValidMonth("2026-11-28")).toBe(false);
    expect(isValidMonth("")).toBe(false);
  });
});

describe("shiftMonth", () => {
  it("年をまたいで進める・戻す", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(shiftMonth("2026-11", 0)).toBe("2026-11");
    expect(shiftMonth("2026-11", 14)).toBe("2028-01");
  });
});

describe("daysInMonth", () => {
  it("月末日を返す（うるう年を考慮）", () => {
    expect(daysInMonth("2026-11")).toBe(30);
    expect(daysInMonth("2026-12")).toBe(31);
    expect(daysInMonth("2026-02")).toBe(28);
    expect(daysInMonth("2028-02")).toBe(29);
    expect(daysInMonth("2100-02")).toBe(28);
  });
});

describe("aggregateDailyExpenses", () => {
  it("対象月の全日を返し、支出のない日は0円", () => {
    const result = aggregateDailyExpenses([], "2026-02");
    expect(result).toHaveLength(28);
    expect(result[0]).toEqual({ date: "2026-02-01", total: 0 });
    expect(result[27]).toEqual({ date: "2026-02-28", total: 0 });
  });

  it("同じ日の支出を合計し、対象月以外は無視する", () => {
    const result = aggregateDailyExpenses(
      [
        { spent_on: "2026-11-01", amount: 500 },
        { spent_on: "2026-11-01", amount: 300 },
        { spent_on: "2026-11-30", amount: 1000 },
        { spent_on: "2026-10-31", amount: 9999 },
        { spent_on: "2026-12-01", amount: 9999 },
      ],
      "2026-11",
    );
    expect(result).toHaveLength(30);
    expect(result[0]).toEqual({ date: "2026-11-01", total: 800 });
    expect(result[1]).toEqual({ date: "2026-11-02", total: 0 });
    expect(result[29]).toEqual({ date: "2026-11-30", total: 1000 });
    expect(result.reduce((sum, d) => sum + d.total, 0)).toBe(1800);
  });
});

describe("aggregateMonthlyExpenses", () => {
  it("支出がなければ空配列", () => {
    expect(aggregateMonthlyExpenses([], "2026-11")).toEqual([]);
  });

  it("最初の月から今月まで、支出のない月を0円で埋める（年またぎ）", () => {
    const result = aggregateMonthlyExpenses(
      [
        { spent_on: "2025-11-15", amount: 1000 },
        { spent_on: "2025-11-20", amount: 500 },
        { spent_on: "2026-02-01", amount: 200 },
      ],
      "2026-03",
    );
    expect(result).toEqual([
      { month: "2025-11", total: 1500 },
      { month: "2025-12", total: 0 },
      { month: "2026-01", total: 0 },
      { month: "2026-02", total: 200 },
      { month: "2026-03", total: 0 },
    ]);
  });

  it("今月より後の支出があればその月まで含める", () => {
    const result = aggregateMonthlyExpenses(
      [
        { spent_on: "2026-11-01", amount: 100 },
        { spent_on: "2027-01-01", amount: 300 },
      ],
      "2026-11",
    );
    expect(result.map((m) => m.month)).toEqual([
      "2026-11",
      "2026-12",
      "2027-01",
    ]);
  });

  it("入力の並び順に依存しない", () => {
    const result = aggregateMonthlyExpenses(
      [
        { spent_on: "2026-11-01", amount: 100 },
        { spent_on: "2026-09-01", amount: 300 },
      ],
      "2026-11",
    );
    expect(result).toEqual([
      { month: "2026-09", total: 300 },
      { month: "2026-10", total: 0 },
      { month: "2026-11", total: 100 },
    ]);
  });
});

describe("sumExpenses", () => {
  it("合計金額を返す", () => {
    expect(sumExpenses([])).toBe(0);
    expect(
      sumExpenses([
        { spent_on: "2026-11-01", amount: 100 },
        { spent_on: "2026-11-02", amount: 250 },
      ]),
    ).toBe(350);
  });
});
