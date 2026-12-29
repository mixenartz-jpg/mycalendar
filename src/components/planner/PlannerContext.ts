"use client";

import { createContext, useContext } from "react";
import type { DayItem } from "@/data/types";
import type { Day } from "@/lib/dates";

export interface PlannerContextValue {
  today: Day;
  minute: number;
  toggleItem: (item: DayItem) => void;
  openItem: (item: DayItem) => void;
  /** Görevi güne ve saate koyar; `startMinute` null ise saatsiz olur. */
  placeItem: (item: DayItem, day: Day, startMinute: number | null) => void;
}

export const PlannerContext = createContext<PlannerContextValue | null>(null);

export function usePlannerContext(): PlannerContextValue {
  const value = useContext(PlannerContext);
  if (!value) throw new Error("PlannerContext yalnız PlannerApp içinde kullanılır.");
  return value;
}
