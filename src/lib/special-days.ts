import type { SpecialDay } from "@/data/types";
import { addDays, daysBetween, type Day } from "./dates";

/** Her yıl tekrarlanan günün verilen yıldaki tarihi. 29 Şubat gerekirse 28'ine çekilir. */
function inYear(day: Day, year: string): Day {
  const target = `${year}${day.slice(4)}`;
  const isLeapDay = day.endsWith("-02-29");
  return isLeapDay && addDays(`${year}-02-28`, 1) !== target ? `${year}-02-28` : target;
}

export function occursOn(special: SpecialDay, day: Day): boolean {
  return special.isYearly ? inYear(special.day, day.slice(0, 4)) === day : special.day === day;
}

export interface Upcoming {
  special: SpecialDay;
  /** Sıradaki tarihi. */
  day: Day;
  daysLeft: number;
}

function nextDay(special: SpecialDay, today: Day): Day | null {
  if (!special.isYearly) return special.day >= today ? special.day : null;
  const year = today.slice(0, 4);
  const thisYear = inYear(special.day, year);
  return thisYear >= today ? thisYear : inYear(special.day, String(Number(year) + 1));
}

/** Bugün ve sonrasındaki önemli günler, yakından uzağa. */
export function upcoming(specialDays: SpecialDay[], today: Day): Upcoming[] {
  return specialDays
    .flatMap((special) => {
      const day = nextDay(special, today);
      return day ? [{ special, day, daysLeft: daysBetween(today, day) }] : [];
    })
    .sort((a, b) => a.daysLeft - b.daysLeft);
}

export function formatDaysLeft(daysLeft: number): string {
  if (daysLeft === 0) return "bugün";
  return daysLeft === 1 ? "yarın" : `${daysLeft} gün`;
}
