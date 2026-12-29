"use client";

import { useMemo } from "react";
import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useToast } from "@/components/ui/Toast";
import type { Day } from "@/lib/dates";
import type { TaskDraft } from "@/lib/parse-task";
import { createClient } from "@/lib/supabase/client";
import { fromCategory, fromGoal, fromLog, fromMark, fromSpecialDay, fromTask, fromTaskPatch } from "./mappers";
import {
  applyGoal, applyLog, applyMark, applySpecialDay, applyTaskPatch, removeCategory, saveCategory, type PlannerData,
} from "./optimistic";
import { PLANNER_KEY } from "./queries";
import type { Category, DayLog, Goal, Routine, RoutineMark, SpecialDay, Task } from "./types";

const SAVE_ERROR = "Kaydedilemedi. İnternetini kontrol edip tekrar dene.";

/** Hızlı eklemeden gelen taslak ya da pencerede doldurulan yeni görev. */
export type NewTask = Omit<TaskDraft, "day"> &
  Pick<Task, "day"> &
  Partial<Pick<Task, "color" | "note" | "checklist" | "isImportant">>;

export type NewRoutine = Omit<Routine, "id" | "startDay" | "endDay">;

/** Her eylem kaydın başarılı olup olmadığını döndürür; hatayı kendisi bildirir. */
export interface PlannerActions {
  addTasks: (drafts: NewTask[]) => Promise<Task[] | null>;
  updateTask: (id: string, patch: Partial<Omit<Task, "id">>) => Promise<boolean>;
  deleteTasks: (ids: string[]) => Promise<boolean>;
  restoreTask: (task: Task) => Promise<boolean>;
  saveMark: (mark: RoutineMark) => Promise<boolean>;
  addRoutine: (routine: NewRoutine) => Promise<boolean>;
  editRoutine: (id: string, routine: NewRoutine) => Promise<boolean>;
  removeRoutine: (id: string) => Promise<boolean>;
  saveGoal: (goal: Goal) => Promise<boolean>;
  deleteGoal: (id: string) => Promise<boolean>;
  saveLog: (log: DayLog) => Promise<boolean>;
  saveCategory: (category: Category) => Promise<boolean>;
  deleteCategory: (id: string) => Promise<boolean>;
  saveSpecialDay: (special: SpecialDay) => Promise<boolean>;
  deleteSpecialDay: (id: string) => Promise<boolean>;
}

type Apply = (data: PlannerData) => PlannerData;
type Send = (db: ReturnType<typeof createClient>) => PromiseLike<{ error: unknown }>;

function createRunner(client: QueryClient, onError: () => void) {
  let pending = 0;

  /** Önce ekranı günceller, sonra kaydeder. Hata olursa ekran eski hâline döner. */
  return async function run(apply: Apply, send: Send): Promise<boolean> {
    pending += 1;
    await client.cancelQueries({ queryKey: PLANNER_KEY });
    const before = client.getQueriesData<PlannerData>({ queryKey: PLANNER_KEY });
    client.setQueriesData<PlannerData>({ queryKey: PLANNER_KEY }, (data) => data && apply(data));

    let isSaved = false;
    try {
      const { error } = await send(createClient());
      isSaved = !error;
    } catch {
      isSaved = false;
    }
    if (!isSaved) {
      before.forEach(([key, data]) => client.setQueryData(key, data));
      onError();
    }

    pending -= 1;
    // Arkada bekleyen kayıt varken yenilemek ekranı bir an geri alırdı.
    if (pending === 0) void client.invalidateQueries({ queryKey: PLANNER_KEY });
    return isSaved;
  };
}

function toNewTasks(drafts: NewTask[]): Task[] {
  return drafts.map((draft) => ({
    isImportant: false, color: null, note: "", checklist: [], ...draft, id: crypto.randomUUID(), doneAt: null,
  }));
}

/** Aynı anda eklenenler yazıldıkları sırada kalsın diye saatleri birer milisaniye ayrılır. */
function toRows(tasks: Task[]) {
  const now = Date.now();
  return tasks.map((task, i) => ({ ...fromTask(task), created_at: new Date(now + i).toISOString() }));
}

const routineArgs = (id: string, today: Day, routine: NewRoutine) => ({
  p_id: id,
  p_today: today,
  p_title: routine.title,
  p_subject: routine.subject,
  p_start_minute: routine.startMinute,
  p_duration_minutes: routine.durationMinutes,
  p_weekdays: routine.weekdays,
  p_color: routine.color,
});

const unchanged: Apply = (data) => data;

export function usePlannerActions(today: Day): PlannerActions {
  const client = useQueryClient();
  const toast = useToast();
  const run = useMemo(() => createRunner(client, () => toast(SAVE_ERROR)), [client, toast]);

  return useMemo<PlannerActions>(() => ({
    async addTasks(drafts) {
      const tasks = toNewTasks(drafts);
      const isSaved = await run(
        (data) => ({ ...data, tasks: [...data.tasks, ...tasks] }),
        (db) => db.from("tasks").insert(toRows(tasks)),
      );
      return isSaved ? tasks : null;
    },
    updateTask: (id, patch) =>
      run((data) => applyTaskPatch(data, id, patch), (db) => db.from("tasks").update(fromTaskPatch(patch)).eq("id", id)),
    deleteTasks: (ids) =>
      run(
        (data) => ({ ...data, tasks: data.tasks.filter((task) => !ids.includes(task.id)) }),
        (db) => db.from("tasks").delete().in("id", ids),
      ),
    restoreTask: (task) =>
      run((data) => ({ ...data, tasks: [...data.tasks, task] }), (db) => db.from("tasks").insert(fromTask(task))),
    saveMark: (mark) =>
      run((data) => applyMark(data, mark), (db) => db.from("routine_marks").upsert(fromMark(mark), { onConflict: "routine_id,day" })),
    addRoutine: (routine) =>
      run(unchanged, (db) =>
        db.from("routines").insert({
          title: routine.title,
          subject: routine.subject,
          start_minute: routine.startMinute,
          duration_minutes: routine.durationMinutes,
          weekdays: routine.weekdays,
          color: routine.color,
          start_day: today,
        })),
    editRoutine: (id, routine) => run(unchanged, (db) => db.rpc("edit_routine", routineArgs(id, today, routine))),
    removeRoutine: (id) => run(unchanged, (db) => db.rpc("remove_routine", { p_id: id, p_today: today })),
    saveGoal: (goal) => run((data) => applyGoal(data, goal), (db) => db.from("goals").upsert(fromGoal(goal))),
    deleteGoal: (id) =>
      run(
        (data) => ({ ...data, goals: data.goals.filter((goal) => goal.id !== id) }),
        (db) => db.from("goals").delete().eq("id", id),
      ),
    saveLog: (log) =>
      run((data) => applyLog(data, log), (db) => db.from("day_logs").upsert(fromLog(log), { onConflict: "user_id,day" })),
    saveCategory: (category) =>
      run((data) => saveCategory(data, category), (db) => db.from("categories").upsert(fromCategory(category))),
    deleteCategory: (id) =>
      run((data) => removeCategory(data, id), (db) => db.from("categories").delete().eq("id", id)),
    saveSpecialDay: (special) =>
      run((data) => applySpecialDay(data, special), (db) => db.from("special_days").upsert(fromSpecialDay(special))),
    deleteSpecialDay: (id) =>
      run(
        (data) => ({ ...data, specialDays: data.specialDays.filter((special) => special.id !== id) }),
        (db) => db.from("special_days").delete().eq("id", id),
      ),
  }), [run, today]);
}
