import { expect, test } from "vitest";
import type { DayItem } from "@/data/types";
import { markDuplicates, parseList } from "@/lib/parse-task";

const T = "2026-12-29";
const existing: DayItem = {
  kind: "routine", id: "r", day: T, title: "Paragraf Çözümü", startMinute: null, durationMinutes: 30,
  subject: "Türkçe", isImportant: false, isRoutine: true, done: false, color: null, note: "", checklist: [],
};

test("günde olan ya da listede yinelenen görev tekrar sayılır", () => {
  const drafts = parseList("Rutin | Paragraf Çözümü\nAYT Fizik\nayt fizik\nKimya", T, T);
  expect(markDuplicates(drafts, [existing])).toEqual([true, false, true, false]);
});
