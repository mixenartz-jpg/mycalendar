/** "2026-12-29" biçiminde takvim günü. Saat dilimi taşımaz. */
export type Day = string;

const DAY_MS = 86_400_000;
export const MINUTES_IN_DAY = 1440;

const MONTHS = [
  "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
  "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık",
];
const WEEKDAYS = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];
export const WEEKDAYS_SHORT = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];

const istanbulClock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Istanbul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function clockParts(now: Date): Record<string, string> {
  return Object.fromEntries(istanbulClock.formatToParts(now).map((part) => [part.type, part.value]));
}

const toUtc = (day: Day): Date => new Date(`${day}T00:00:00Z`);
const fromUtc = (date: Date): Day => date.toISOString().slice(0, 10);

export function todayIn(now: Date): Day {
  const parts = clockParts(now);
  return `${parts.year}-${parts.month}-${parts.day}`;
}

/** İstanbul'da gece yarısından beri geçen dakika. */
export function minuteIn(now: Date): number {
  const parts = clockParts(now);
  return Number(parts.hour) * 60 + Number(parts.minute);
}

export function isDay(value: string | null | undefined): value is Day {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = toUtc(value);
  return !Number.isNaN(date.getTime()) && fromUtc(date) === value;
}

export function addDays(day: Day, n: number): Day {
  return fromUtc(new Date(toUtc(day).getTime() + n * DAY_MS));
}

export function daysBetween(from: Day, to: Day): number {
  return Math.round((toUtc(to).getTime() - toUtc(from).getTime()) / DAY_MS);
}

/** 1 = Pazartesi … 7 = Pazar */
export function isoWeekday(day: Day): number {
  return toUtc(day).getUTCDay() || 7;
}

export function weekStart(day: Day): Day {
  return addDays(day, 1 - isoWeekday(day));
}

export function weekDays(day: Day): Day[] {
  const start = weekStart(day);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function monthStart(day: Day): Day {
  return `${day.slice(0, 8)}01`;
}

export function addMonths(day: Day, n: number): Day {
  const date = toUtc(monthStart(day));
  date.setUTCMonth(date.getUTCMonth() + n);
  return fromUtc(date);
}

/** Ayı kapsayan, Pazartesi başlayan tam haftalar. */
export function monthGrid(day: Day): Day[] {
  const first = weekStart(monthStart(day));
  const last = addDays(weekStart(addDays(addMonths(day, 1), -1)), 6);
  const count = (toUtc(last).getTime() - toUtc(first).getTime()) / DAY_MS + 1;
  return Array.from({ length: count }, (_, i) => addDays(first, i));
}

export function dayOfMonth(day: Day): number {
  return Number(day.slice(8));
}

const monthName = (day: Day): string => MONTHS[Number(day.slice(5, 7)) - 1];
export const weekdayName = (day: Day): string => WEEKDAYS[isoWeekday(day) - 1];

export function formatShortDay(day: Day): string {
  return `${dayOfMonth(day)} ${monthName(day)}`;
}

export function formatDay(day: Day): string {
  return `${formatShortDay(day)} ${weekdayName(day)}`;
}

export function formatMonth(day: Day): string {
  return `${monthName(day)} ${day.slice(0, 4)}`;
}

export function formatWeek(day: Day): string {
  const days = weekDays(day);
  const [first, last] = [days[0], days[6]];
  return first.slice(0, 7) === last.slice(0, 7)
    ? `${dayOfMonth(first)} - ${formatShortDay(last)}`
    : `${formatShortDay(first)} - ${formatShortDay(last)}`;
}

/** Bugüne göre okunur gün: "dün", "yarın", "Cuma", "20 Aralık". */
export function relativeDay(day: Day, today: Day): string {
  if (day === today) return "bugün";
  if (day === addDays(today, -1)) return "dün";
  if (day === addDays(today, 1)) return "yarın";
  return formatDay(day);
}

export function formatMinute(minute: number): string {
  const m = minute % MINUTES_IN_DAY;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

export function formatDuration(minutes: number | null): string {
  if (!minutes) return "";
  if (minutes < 60) return `${minutes} dk`;
  if (minutes % 30 === 0) return `${String(minutes / 60).replace(".", ",")} saat`;
  return `${Math.floor(minutes / 60)} saat ${minutes % 60} dk`;
}
