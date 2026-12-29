import { isSubject, type Subject } from "@/lib/subjects";
import type { Row } from "@/lib/supabase/types";
import type { DayLog, Goal, Routine, RoutineMark, Task } from "./types";

const toSubject = (value: string): Subject => (isSubject(value) ? value : "Kişisel");

export function toTask(row: Row<"tasks">): Task {
  return {
    id: row.id,
    title: row.title,
    day: row.day,
    startMinute: row.start_minute,
    durationMinutes: row.duration_minutes,
    subject: toSubject(row.subject),
    isImportant: row.is_important,
    isRoutine: row.is_routine,
    doneAt: row.done_at,
  };
}

export function fromTask(task: Task) {
  return { id: task.id, ...fromTaskPatch(task), title: task.title, day: task.day };
}

/** Yalnız verilen alanları gönderir; undefined alanlar JSON'a hiç yazılmaz. */
export function fromTaskPatch(patch: Partial<Task>): Partial<Row<"tasks">> {
  return {
    title: patch.title,
    day: patch.day,
    start_minute: patch.startMinute,
    duration_minutes: patch.durationMinutes,
    subject: patch.subject,
    is_important: patch.isImportant,
    is_routine: patch.isRoutine,
    done_at: patch.doneAt,
  };
}

export function toRoutine(row: Row<"routines">): Routine {
  return {
    id: row.id,
    title: row.title,
    subject: toSubject(row.subject),
    startMinute: row.start_minute,
    durationMinutes: row.duration_minutes,
    weekdays: row.weekdays,
    startDay: row.start_day,
    endDay: row.end_day,
  };
}

export function toMark(row: Row<"routine_marks">): RoutineMark {
  return {
    routineId: row.routine_id,
    day: row.day,
    done: row.done,
    skipped: row.skipped,
    hasTimeOverride: row.has_time_override,
    startMinute: row.start_minute,
  };
}

export function fromMark(mark: RoutineMark) {
  return {
    routine_id: mark.routineId,
    day: mark.day,
    done: mark.done,
    skipped: mark.skipped,
    has_time_override: mark.hasTimeOverride,
    start_minute: mark.startMinute,
  };
}

export function toGoal(row: Row<"goals">): Goal {
  return {
    id: row.id,
    period: row.period === "month" ? "month" : "week",
    periodStart: row.period_start,
    title: row.title,
    target: row.target,
    progress: row.progress,
    step: row.step,
    doneAt: row.done_at,
  };
}

export function fromGoal(goal: Goal) {
  return {
    id: goal.id,
    period: goal.period,
    period_start: goal.periodStart,
    title: goal.title,
    target: goal.target,
    progress: goal.progress,
    step: goal.step,
    done_at: goal.doneAt,
  };
}

export function toLog(row: Row<"day_logs">): DayLog {
  return {
    day: row.day,
    note: row.note,
    studyMinutes: row.study_minutes,
    screenMinutes: row.screen_minutes,
  };
}

export function fromLog(log: DayLog) {
  return {
    day: log.day,
    note: log.note,
    study_minutes: log.studyMinutes,
    screen_minutes: log.screenMinutes,
  };
}
