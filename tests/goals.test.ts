import { describe, expect, test } from "vitest";
import type { Goal } from "@/data/types";
import { bumpGoal, goalsFor, withProgress } from "@/lib/planner";

const now = new Date("2026-12-29T10:00:00Z");
const goal = (patch: Partial<Goal>): Goal => ({
  id: "g", period: "week", periodStart: "2026-12-28", title: "Paragraf", target: 300, progress: 0, step: 10, doneAt: null, ...patch,
});

test("yalnız o haftanın ve ayın hedefleri görünür", () => {
  const goals = [
    goal({ id: "bu-hafta" }), goal({ id: "gecen-hafta", periodStart: "2026-12-21" }),
    goal({ id: "bu-ay", period: "month", periodStart: "2026-12-01" }),
    goal({ id: "gelecek-ay", period: "month", periodStart: "2027-01-01" }),
  ];
  const { week, month } = goalsFor(goals, "2026-12-29");
  expect(week.map((g) => g.id)).toEqual(["bu-hafta"]);
  expect(month.map((g) => g.id)).toEqual(["bu-ay"]);
});

describe("hedef ilerlemesi", () => {
  test("adım kadar artar, hedefe varınca tamamlanır", () => {
    expect(bumpGoal(goal({ progress: 280 }), now)).toMatchObject({ progress: 290, doneAt: null });
    expect(bumpGoal(goal({ progress: 295 }), now)).toMatchObject({ progress: 305, doneAt: now.toISOString() });
  });

  test("sayı geri çekilince tamamlanma kalkar", () => {
    expect(withProgress(goal({ progress: 305, doneAt: "x" }), 100, now)).toMatchObject({ progress: 100, doneAt: null });
  });

  test("yazılı hedef işaretlenip geri alınır", () => {
    const done = bumpGoal(goal({ target: null }), now);
    expect(done.doneAt).toBe(now.toISOString());
    expect(bumpGoal(done, now).doneAt).toBeNull();
  });
});
