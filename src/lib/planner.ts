import type { DayItem, Goal, Routine, RoutineMark, Task } from "@/data/types";
import { isoWeekday, monthStart, weekStart, type Day } from "./dates";

export function taskToItem(task: Task): DayItem {
  return {
    kind: "task",
    id: task.id,
    day: task.day,
    title: task.title,
    startMinute: task.startMinute,
    durationMinutes: task.durationMinutes,
    subject: task.subject,
    isImportant: task.isImportant,
    isRoutine: task.isRoutine,
    color: task.color,
    note: task.note,
    checklist: task.checklist,
    done: task.doneAt !== null,
  };
}

function isRoutineDay(routine: Routine, day: Day): boolean {
  return (
    day >= routine.startDay &&
    (routine.endDay === null || day <= routine.endDay) &&
    routine.weekdays.includes(isoWeekday(day))
  );
}

function routineToItem(routine: Routine, day: Day, mark: RoutineMark | undefined): DayItem {
  return {
    kind: "routine",
    id: routine.id,
    day,
    title: routine.title,
    startMinute: mark?.hasTimeOverride ? mark.startMinute : routine.startMinute,
    durationMinutes: mark?.durationMinutes ?? routine.durationMinutes,
    subject: routine.subject,
    isImportant: false,
    isRoutine: true,
    color: routine.color,
    note: "",
    checklist: [],
    done: mark?.done ?? false,
  };
}

export function itemsForDay(day: Day, tasks: Task[], routines: Routine[], marks: RoutineMark[]): DayItem[] {
  const fromTasks = tasks.filter((task) => task.day === day).map(taskToItem);
  const fromRoutines = routines
    .filter((routine) => isRoutineDay(routine, day))
    .map((routine) => ({
      routine,
      mark: marks.find((m) => m.routineId === routine.id && m.day === day),
    }))
    .filter(({ mark }) => !mark?.skipped)
    .map(({ routine, mark }) => routineToItem(routine, day, mark));
  return [...fromTasks, ...fromRoutines];
}

/** Günü geçmiş ve yapılmamış görevler, eskiden yeniye. */
export function leftovers(tasks: Task[], today: Day): Task[] {
  return tasks
    .filter((task) => task.day !== null && task.day < today && task.doneAt === null && !task.isRoutine)
    .sort((a, b) => (a.day ?? "").localeCompare(b.day ?? ""));
}

/** Günü belli olmayan, yapılmamış görevler. */
export function someday(tasks: Task[]): Task[] {
  return tasks.filter((task) => task.day === null && task.doneAt === null);
}

export function splitByTime(items: DayItem[]): { untimed: DayItem[]; timed: DayItem[] } {
  return {
    untimed: items
      .filter((item) => item.startMinute === null)
      .sort((a, b) => Number(a.done) - Number(b.done)),
    timed: items
      .filter((item) => item.startMinute !== null)
      .sort((a, b) => (a.startMinute ?? 0) - (b.startMinute ?? 0)),
  };
}

export function goalsFor(goals: Goal[], day: Day): { week: Goal[]; month: Goal[] } {
  return {
    week: goals.filter((goal) => goal.period === "week" && goal.periodStart === weekStart(day)),
    month: goals.filter((goal) => goal.period === "month" && goal.periodStart === monthStart(day)),
  };
}

export function withProgress(goal: Goal, progress: number, now: Date): Goal {
  if (goal.target === null) return goal;
  const isDone = progress >= goal.target;
  return { ...goal, progress, doneAt: isDone ? (goal.doneAt ?? now.toISOString()) : null };
}

/** Sayılı hedefi adımı kadar artırır, yazılı hedefi işaretler ya da işaretini kaldırır. */
export function bumpGoal(goal: Goal, now: Date): Goal {
  if (goal.target === null) return { ...goal, doneAt: goal.doneAt ? null : now.toISOString() };
  return withProgress(goal, goal.progress + goal.step, now);
}
