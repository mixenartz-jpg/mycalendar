import { describe, expect, test } from "vitest";
import type { Routine, RoutineMark, Task } from "@/data/types";
import { itemsForDay, leftovers, someday, splitByTime } from "@/lib/planner";

const task = (patch: Partial<Task>): Task => ({
  id: "t", title: "Görev", day: "2026-12-29", startMinute: null, durationMinutes: null,
  subject: "Kişisel", isImportant: false, isRoutine: false, doneAt: null, color: null, note: "", checklist: [], ...patch,
});
const routine: Routine = {
  id: "r", title: "Paragraf", subject: "Türkçe", startMinute: 600, durationMinutes: 30,
  weekdays: [1, 3, 5], startDay: "2026-12-28", endDay: "2027-01-01", color: null,
};
const mark = (patch: Partial<RoutineMark>): RoutineMark => ({
  routineId: "r", day: "2026-12-30", done: false, skipped: false, hasTimeOverride: false, startMinute: null, durationMinutes: null, ...patch,
});

describe("Kalanlar", () => {
  test("yalnız geçmişteki yapılmamış görevler, eskiden yeniye", () => {
    const tasks = [
      task({ id: "dun", day: "2026-12-28" }),
      task({ id: "eski", day: "2026-12-20" }),
      task({ id: "bugun" }),
      task({ id: "bitmis", day: "2026-12-28", doneAt: "2026-12-28T10:00:00Z" }),
      task({ id: "bir-ara", day: null }),
      task({ id: "rutin", day: "2026-12-28", isRoutine: true }),
    ];
    expect(leftovers(tasks, "2026-12-29").map((t) => t.id)).toEqual(["eski", "dun"]);
  });
});

test("Bir ara: yalnız günü olmayan ve yapılmamış görevler", () => {
  const tasks = [task({}), task({ id: "izle", day: null }), task({ id: "bitti", day: null, doneAt: "x" })];
  expect(someday(tasks).map((t) => t.id)).toEqual(["izle"]);
});

describe("rutinler", () => {
  const on = (day: string, marks: RoutineMark[] = []) => itemsForDay(day, [], [routine], marks);

  test("yalnız seçilen günlerde ve tarih aralığında görünür", () => {
    expect(on("2026-12-29")).toEqual([]);
    expect(on("2026-12-30")).toHaveLength(1);
    expect(on("2026-12-28")).toHaveLength(1);
    expect(on("2027-01-01")).toHaveLength(1);
    expect(on("2026-12-25")).toEqual([]);
    expect(on("2027-01-04")).toEqual([]);
  });

  test("işaret yalnız o günü etkiler", () => {
    expect(on("2026-12-30", [mark({ done: true })])[0].done).toBe(true);
    expect(on("2027-01-01", [mark({ done: true })])[0].done).toBe(false);
    expect(on("2026-12-30", [mark({ skipped: true })])).toEqual([]);
    expect(on("2026-12-30")[0].startMinute).toBe(600);
    expect(on("2026-12-30", [mark({ hasTimeOverride: true })])[0].startMinute).toBeNull();
    expect(on("2026-12-30", [mark({ hasTimeOverride: true, startMinute: 0 })])[0].startMinute).toBe(0);
    expect(on("2026-12-30", [mark({ durationMinutes: 75 })])[0].durationMinutes).toBe(75);
  });
});

test("saatsizlerde yapılanlar sona, saatliler saate göre", () => {
  const items = itemsForDay("2026-12-29", [
    task({ id: "a", doneAt: "x" }), task({ id: "b" }),
    task({ id: "c", startMinute: 1200 }), task({ id: "d", startMinute: 0 }),
  ], [], []);
  const { untimed, timed } = splitByTime(items);
  expect(untimed.map((i) => i.id)).toEqual(["b", "a"]);
  expect(timed.map((i) => i.id)).toEqual(["d", "c"]);
});
