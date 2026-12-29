import { DEFAULT_SUBJECT, type Subject } from "@/lib/subjects";
import type { Category, DayLog, Goal, Routine, RoutineMark, SpecialDay, Task } from "./types";

export interface PlannerData {
  tasks: Task[];
  routines: Routine[];
  marks: RoutineMark[];
  goals: Goal[];
  logs: DayLog[];
  categories: Category[];
  specialDays: SpecialDay[];
}

export const EMPTY_PLANNER: PlannerData = {
  tasks: [], routines: [], marks: [], goals: [], logs: [], categories: [], specialDays: [],
};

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

export function applySpecialDay(data: PlannerData, special: SpecialDay): PlannerData {
  return { ...data, specialDays: upsert(data.specialDays, special, (s) => s.id === special.id) };
}

function moveSubject(data: PlannerData, from: Subject, to: Subject): PlannerData {
  if (from === to) return data;
  const move = <T extends { subject: Subject }>(row: T): T => (row.subject === from ? { ...row, subject: to } : row);
  return { ...data, tasks: data.tasks.map(move), routines: data.routines.map(move) };
}

/** Ad değiştiyse görevler ve rutinler de yeni adı alır (veritabanı da aynısını yapar). */
export function saveCategory(data: PlannerData, category: Category): PlannerData {
  const previous = data.categories.find((c) => c.id === category.id);
  const moved = previous ? moveSubject(data, previous.name, category.name) : data;
  return { ...moved, categories: upsert(data.categories, category, (c) => c.id === category.id) };
}

export function removeCategory(data: PlannerData, id: string): PlannerData {
  const category = data.categories.find((c) => c.id === id);
  if (!category) return data;
  return {
    ...moveSubject(data, category.name, DEFAULT_SUBJECT),
    categories: data.categories.filter((c) => c.id !== id),
  };
}
