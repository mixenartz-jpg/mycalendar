import type { Goal } from "@/data/types";
import { addDays, addMonths, formatMonth, formatWeek, monthStart, weekStart, type Day } from "./dates";

type Period = Goal["period"];

/** Seçim listesinde kaç dönem ileri gidilebilir. */
const AHEAD: Record<Period, number> = { week: 30, month: 12 };

export function periodStartOf(period: Period, day: Day): Day {
  return period === "week" ? weekStart(day) : monthStart(day);
}

export function shiftPeriod(period: Period, start: Day, n: number): Day {
  return period === "week" ? addDays(start, n * 7) : addMonths(start, n);
}

export function formatPeriod(period: Period, start: Day): string {
  return period === "week" ? formatWeek(start) : formatMonth(start);
}

export function periodLabel(period: Period, start: Day, today: Day): string {
  const current = periodStartOf(period, today);
  const unit = period === "week" ? "hafta" : "ay";
  if (start === current) return `Bu ${unit}`;
  if (start === shiftPeriod(period, current, 1)) return `Gelecek ${unit}`;
  return formatPeriod(period, start);
}

/** Bu dönemden başlayan seçenekler; seçili dönem aralık dışındaysa o da eklenir. */
export function periodOptions(period: Period, today: Day, selected: Day): Day[] {
  const current = periodStartOf(period, today);
  const starts = Array.from({ length: AHEAD[period] + 1 }, (_, i) => shiftPeriod(period, current, i));
  return starts.includes(selected) ? starts : [...starts, selected].sort();
}
