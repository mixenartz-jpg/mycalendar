import { expect, test } from "vitest";
import type { DayItem } from "@/data/types";
import { gridStart, placeItems, snapMinute } from "@/lib/timeline";

const item = (startMinute: number, durationMinutes: number | null): DayItem => ({
  kind: "task", id: String(startMinute), day: "2026-12-29", title: "x", startMinute, durationMinutes,
  subject: "Kişisel", isImportant: false, isRoutine: false, done: false,
});

test("çakışan görevler yan yana durur", () => {
  const placed = placeItems([item(1020, 120), item(1080, 120), item(1200, 90)], 360);
  expect(placed.map((p) => [p.lane, p.lanes])).toEqual([[0, 2], [1, 2], [0, 1]]);
});

test("gece yarısını aşan görev gün sonunda kesilir", () => {
  expect(placeItems([item(1380, 120)], 360)[0]).toMatchObject({ top: 1020, height: 60 });
});

test("süresiz görev 30 dakika görünür", () => {
  expect(placeItems([item(600, null)], 360)[0].height).toBe(30);
});

test("çizelge 06:00'da, daha erken görev varsa onun saatinde başlar", () => {
  expect(gridStart([item(600, 60)])).toBe(360);
  expect(gridStart([item(330, 60)])).toBe(300);
  expect(gridStart([])).toBe(360);
});

test("bırakılan yer 15 dakikaya yuvarlanır ve gün içinde kalır", () => {
  expect(snapMinute(1027, 60, 360)).toBe(1020);
  expect(snapMinute(1435, 60, 360)).toBe(1380);
  expect(snapMinute(100, 60, 360)).toBe(360);
  expect(snapMinute(500, 1440, 360)).toBe(360);
});
