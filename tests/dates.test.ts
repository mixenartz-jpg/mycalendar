import { describe, expect, test } from "vitest";
import {
  addDays,
  formatDay,
  formatDuration,
  formatMinute,
  isoWeekday,
  monthGrid,
  todayIn,
  weekDays,
  weekStart,
} from "@/lib/dates";

describe("gün hesabı", () => {
  test("gün İstanbul saatiyle gece yarısı değişir", () => {
    expect(todayIn(new Date("2026-12-29T20:59:00Z"))).toBe("2026-12-29");
    expect(todayIn(new Date("2026-12-29T21:00:00Z"))).toBe("2026-12-30");
  });

  test("yıl geçişinde gün ekler ve çıkarır", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-01-01", -1)).toBe("2026-12-31");
  });

  test("hafta Pazartesi başlar", () => {
    expect(weekStart("2027-01-03")).toBe("2026-12-28");
    expect(weekStart("2026-12-28")).toBe("2026-12-28");
    expect(weekDays("2026-12-29")).toEqual([
      "2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31",
      "2027-01-01", "2027-01-02", "2027-01-03",
    ]);
    expect(isoWeekday("2026-12-29")).toBe(2);
    expect(isoWeekday("2027-01-03")).toBe(7);
  });

  test("ay tablosu tam haftalardan oluşur", () => {
    expect(monthGrid("2026-12-15")[0]).toBe("2026-11-30");
    expect(monthGrid("2026-12-15")).toHaveLength(35);
    expect(monthGrid("2026-08-01")).toHaveLength(42);
  });
});

describe("yazıya çevirme", () => {
  test("tarih, saat ve süre Türkçe yazılır", () => {
    expect(formatDay("2026-12-29")).toBe("29 Aralık Salı");
    expect(formatMinute(1020)).toBe("17:00");
    expect(formatMinute(1500)).toBe("01:00");
    expect(formatDuration(null)).toBe("");
    expect(formatDuration(45)).toBe("45 dk");
    expect(formatDuration(90)).toBe("1,5 saat");
    expect(formatDuration(120)).toBe("2 saat");
    expect(formatDuration(80)).toBe("1 saat 20 dk");
  });
});
