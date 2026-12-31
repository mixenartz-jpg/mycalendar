"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { addMonths, monthStart, weekStart, type Day } from "@/lib/dates";
import { createClient } from "@/lib/supabase/client";
import { toCategory, toGoal, toLog, toMark, toRoutine, toSpecialDay, toTask } from "./mappers";
import { EMPTY_PLANNER, type PlannerData } from "./optimistic";

export const PLANNER_KEY = ["planner"] as const;

export interface DayRange {
  from: Day;
  to: Day;
}

function unwrap<T>(result: { data: T[] | null; error: unknown }): T[] {
  if (result.error) throw result.error;
  return result.data ?? [];
}

async function fetchPlanner({ from, to }: DayRange, today: Day): Promise<PlannerData> {
  const db = createClient();
  const goalsFrom = [weekStart(monthStart(from)), addMonths(today, -12)].sort()[0];
  const [tasks, routines, marks, goals, logs, categories, specialDays] = await Promise.all([
    // Görünen günler, Kalanlar (geçmişte yapılmamış) ve Bir ara (günü yok).
    db.from("tasks").select("*")
      .or(`and(day.gte.${from},day.lte.${to}),and(day.lt.${today},done_at.is.null,is_routine.is.false),and(day.is.null,done_at.is.null)`)
      .order("created_at"),
    db.from("routines").select("*").order("created_at"),
    db.from("routine_marks").select("*").gte("day", from).lte("day", to),
    // İleriki ve son bir yıldaki dönemler de gelir: hedefler takvimden bağımsız gezilir.
    db.from("goals").select("*")
      .gte("period_start", goalsFrom)
      .order("created_at"),
    db.from("day_logs").select("*").gte("day", from).lte("day", to),
    db.from("categories").select("*").order("position").order("created_at"),
    db.from("special_days").select("*").order("day"),
  ]);
  return {
    tasks: unwrap(tasks).map(toTask),
    routines: unwrap(routines).map(toRoutine),
    marks: unwrap(marks).map(toMark),
    goals: unwrap(goals).map(toGoal),
    logs: unwrap(logs).map(toLog),
    categories: unwrap(categories).map(toCategory),
    specialDays: unwrap(specialDays).map(toSpecialDay),
  };
}

export interface PlannerState {
  data: PlannerData;
  isLoading: boolean;
  isError: boolean;
  retry: () => void;
}

export function usePlanner(range: DayRange, today: Day): PlannerState {
  const query = useQuery({
    queryKey: [...PLANNER_KEY, range.from, range.to, today],
    queryFn: () => fetchPlanner(range, today),
    placeholderData: keepPreviousData,
  });
  return {
    data: query.data ?? EMPTY_PLANNER,
    isLoading: query.isPending || query.isPlaceholderData,
    isError: query.isError,
    retry: () => void query.refetch(),
  };
}
