import { expect, test } from "vitest";
import type { DayItem } from "@/data/types";
import { gridStart, placeItems, resizeEnd, resizeStart, snapMinute, spanBetween } from "@/lib/timeline";

const item = (startMinute: number, durationMinutes: number | null): DayItem => ({
  kind: "task", id: String(startMinute), day: "2026-12-29", title: "x", startMinute, durationMinutes,
  subject: "Kişisel", isImportant: false, isRoutine: false, done: false, color: null, note: "", checklist: [],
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

test("alt kenar bitişi 15 dakikalık adımla değiştirir, en az 15 dakika kalır", () => {
  expect(resizeEnd(600, 688)).toEqual({ startMinute: 600, durationMinutes: 90 });
  expect(resizeEnd(600, 500)).toEqual({ startMinute: 600, durationMinutes: 15 });
  expect(resizeEnd(1380, 1600)).toEqual({ startMinute: 1380, durationMinutes: 60 });
});

test("üst kenar başlangıcı değiştirir, bitiş yerinde kalır", () => {
  expect(resizeStart(660, 572, 360)).toEqual({ startMinute: 570, durationMinutes: 90 });
  expect(resizeStart(660, 900, 360)).toEqual({ startMinute: 645, durationMinutes: 15 });
  expect(resizeStart(660, 100, 360)).toEqual({ startMinute: 360, durationMinutes: 300 });
  // Gece yarısını aşan görevin sonrası kaybolmaz: 23:00 + 2 saat → 22:00 + 3 saat.
  expect(resizeStart(1500, 1320, 360)).toEqual({ startMinute: 1320, durationMinutes: 180 });
  expect(resizeStart(1500, 1490, 360)).toEqual({ startMinute: 1425, durationMinutes: 75 });
});

test("boş yerde çekilen aralık iki yöne de çalışır", () => {
  expect(spanBetween(607, 690, 360)).toEqual({ startMinute: 600, durationMinutes: 90 });
  expect(spanBetween(690, 607, 360)).toEqual({ startMinute: 600, durationMinutes: 90 });
  expect(spanBetween(1439, 1439, 360)).toEqual({ startMinute: 1425, durationMinutes: 15 });
});
