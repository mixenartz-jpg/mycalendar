import type { Day } from "@/lib/dates";
import type { Color, Subject } from "@/lib/subjects";

export interface ChecklistItem {
  text: string;
  done: boolean;
}

export interface Category {
  id: string;
  name: Subject;
  color: Color;
  position: number;
}

/** Sınav, doğum günü gibi geri sayılan gün. */
export interface SpecialDay {
  id: string;
  title: string;
  day: Day;
  isYearly: boolean;
}

export interface Task {
  id: string;
  title: string;
  /** null → günü belli değil, Bir ara'da bekler. */
  day: Day | null;
  /** Gece yarısından itibaren dakika. null → saatsiz görev. */
  startMinute: number | null;
  durationMinutes: number | null;
  subject: Subject;
  isImportant: boolean;
  /** Koç listesinden gelen "Rutin | ..." görevi; Kalanlar'a düşmez. */
  isRoutine: boolean;
  /** null → kategorinin rengi. */
  color: Color | null;
  note: string;
  checklist: ChecklistItem[];
  doneAt: string | null;
}

export interface Routine {
  id: string;
  title: string;
  subject: Subject;
  color: Color | null;
  startMinute: number | null;
  durationMinutes: number | null;
  /** 1 = Pazartesi … 7 = Pazar */
  weekdays: number[];
  startDay: Day;
  /** Son geçerli gün (dahil). null → sürüyor. */
  endDay: Day | null;
}

/** Bir rutinin tek bir günündeki durumu. */
export interface RoutineMark {
  routineId: string;
  day: Day;
  done: boolean;
  skipped: boolean;
  hasTimeOverride: boolean;
  startMinute: number | null;
  /** null → rutinin kendi süresi. */
  durationMinutes: number | null;
}

export interface Goal {
  id: string;
  period: "week" | "month";
  periodStart: Day;
  title: string;
  /** null → yazılı hedef, yalnızca işaretlenir. */
  target: number | null;
  progress: number;
  step: number;
  doneAt: string | null;
}

export interface DayLog {
  day: Day;
  note: string;
  studyMinutes: number | null;
  screenMinutes: number | null;
}

/** Ekranda bir günde görünen satır: görev ya da o güne düşen rutin. */
export interface DayItem {
  kind: "task" | "routine";
  id: string;
  day: Day | null;
  title: string;
  startMinute: number | null;
  durationMinutes: number | null;
  subject: Subject;
  isImportant: boolean;
  isRoutine: boolean;
  color: Color | null;
  note: string;
  checklist: ChecklistItem[];
  done: boolean;
}
