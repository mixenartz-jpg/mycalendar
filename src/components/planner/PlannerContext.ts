"use client";

import { createContext, useContext } from "react";
import type { Category, DayItem, SpecialDay } from "@/data/types";
import type { Day } from "@/lib/dates";
import type { Color, Subject } from "@/lib/subjects";
import type { TimeSpan } from "@/lib/timeline";

export interface PlannerContextValue {
  today: Day;
  minute: number;
  categories: Category[];
  specialDays: SpecialDay[];
  /** Görevin kendi rengi, yoksa kategorisinin rengi. */
  colorOf: (item: { color: Color | null; subject: Subject }) => Color;
  toggleItem: (item: DayItem) => void;
  openItem: (item: DayItem) => void;
  /** Çizelgede boş yere çekilen aralık için yeni görev penceresi açar. */
  openNew: (day: Day, span: TimeSpan) => void;
  /** Görevi güne ve saate koyar; `startMinute` null ise saatsiz olur. */
  placeItem: (item: DayItem, day: Day, startMinute: number | null) => void;
  /** Başlangıcı ve süreyi değiştirir. Kayıt bitince çözülür. */
  resizeItem: (item: DayItem, span: TimeSpan) => Promise<unknown>;
}

export const PlannerContext = createContext<PlannerContextValue | null>(null);

export function usePlannerContext(): PlannerContextValue {
  const value = useContext(PlannerContext);
  if (!value) throw new Error("PlannerContext yalnız PlannerApp içinde kullanılır.");
  return value;
}
