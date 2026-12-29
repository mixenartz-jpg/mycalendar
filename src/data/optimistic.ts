import type { DayLog, Goal, Routine, RoutineMark, Task } from "./types";

export interface PlannerData {
  tasks: Task[];
  routines: Routine[];
  marks: RoutineMark[];
  goals: Goal[];
  logs: DayLog[];
}

export const EMPTY_PLANNER: PlannerData = { tasks: [], routines: [], marks: [], goals: [], logs: [] };

/** Eşleşen kaydı yenisiyle değiştirir, yoksa sona ekler. */
function upsert<T>(list: T[], value: T, isSame: (item: T) => boolean): T[] {
  return list.some(isSame) ? list.map((item) => (isSame(item) ? value : item)) : [...list, value];
}

export function applyTaskPatch(data: PlannerData, id: string, patch: Partial<Task>): PlannerData {
  return { ...data, tasks: data.tasks.map((task) => (task.id === id ? { ...task, ...patch } : task)) };
}

export function applyMark(data: PlannerData, mark: RoutineMark): PlannerData {
  return {
    ...data,
    marks: upsert(data.marks, mark, (m) => m.routineId === mark.routineId && m.day === mark.day),
  };
}

export function applyGoal(data: PlannerData, goal: Goal): PlannerData {
  return { ...data, goals: upsert(data.goals, goal, (g) => g.id === goal.id) };
}

export function applyLog(data: PlannerData, log: DayLog): PlannerData {
  return { ...data, logs: upsert(data.logs, log, (l) => l.day === log.day) };
}
