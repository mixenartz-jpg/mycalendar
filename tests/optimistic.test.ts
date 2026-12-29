import { expect, test } from "vitest";
import { applyMark, applyTaskPatch, type PlannerData } from "@/data/optimistic";
import type { RoutineMark, Task } from "@/data/types";

const task: Task = {
  id: "a", title: "Görev", day: "2026-12-29", startMinute: null, durationMinutes: null,
  subject: "Kişisel", isImportant: false, isRoutine: false, doneAt: null,
};
const mark: RoutineMark = {
  routineId: "r", day: "2026-12-29", done: true, skipped: false, hasTimeOverride: false, startMinute: null,
};
const data: PlannerData = Object.freeze({ tasks: [Object.freeze(task)], routines: [], marks: [], goals: [], logs: [] }) as PlannerData;

test("görev değişikliği girdiyi bozmaz", () => {
  const next = applyTaskPatch(data, "a", { startMinute: 600 });
  expect(next.tasks[0].startMinute).toBe(600);
  expect(data.tasks[0].startMinute).toBeNull();
});

test("bilinmeyen görev hiçbir şeyi değiştirmez", () => {
  expect(applyTaskPatch(data, "yok", { startMinute: 600 })).toEqual(data);
});

test("aynı günün işareti ikinci kez eklenmez, yenisi eskisinin yerine geçer", () => {
  const once = applyMark(data, mark);
  const twice = applyMark(once, { ...mark, done: false });
  expect(once.marks).toEqual([mark]);
  expect(twice.marks).toEqual([{ ...mark, done: false }]);
});
