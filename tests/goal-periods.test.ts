import { expect, test } from "vitest";
import { periodLabel, periodOptions, shiftPeriod } from "@/lib/goal-periods";

const T = "2026-12-31"; // Perşembe

test("hafta ve ay ileri geri kayar, yıl sınırını geçer", () => {
  expect(shiftPeriod("week", "2026-12-28", 1)).toBe("2027-01-04");
  expect(shiftPeriod("month", "2026-12-01", 1)).toBe("2027-01-01");
  expect(shiftPeriod("month", "2027-01-01", -1)).toBe("2026-12-01");
});

test("yakın dönemler adıyla, uzaklar tarihiyle okunur", () => {
  expect(periodLabel("week", "2026-12-28", T)).toBe("Bu hafta");
  expect(periodLabel("week", "2027-01-04", T)).toBe("Gelecek hafta");
  expect(periodLabel("week", "2027-01-11", T)).toBe("11 - 17 Ocak");
  expect(periodLabel("month", "2026-12-01", T)).toBe("Bu ay");
  expect(periodLabel("month", "2027-03-01", T)).toBe("Mart 2027");
});

test("seçenekler bugünden başlar, dışarıda kalan seçili dönem de listede olur", () => {
  const weeks = periodOptions("week", T, "2026-12-28");
  expect(weeks[0]).toBe("2026-12-28");
  expect(weeks[1]).toBe("2027-01-04");
  expect(new Set(weeks).size).toBe(weeks.length);
  expect(periodOptions("week", T, "2026-12-07")[0]).toBe("2026-12-07");
  expect(periodOptions("month", T, "2030-01-01").at(-1)).toBe("2030-01-01");
});
