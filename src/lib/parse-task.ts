import type { DayItem } from "@/data/types";
import { addDays, MINUTES_IN_DAY, type Day } from "./dates";
import { DEFAULT_SUBJECT, DEFAULT_SUBJECTS, guessSubject, type Subject } from "./subjects";

export interface TaskDraft {
  title: string;
  day: Day;
  startMinute: number | null;
  durationMinutes: number | null;
  subject: Subject;
  isRoutine: boolean;
}

export const MAX_TITLE_LENGTH = 300;

const DURATION = /(^|[\s|])(\d+(?:[.,]\d+)?)\s*(saat|sa|dakika|dak|dk)(?=[\s|]|$)/i;
const TIME = /(^|\s)(?:saat\s+)?(?:([01]?\d|2[0-3]):([0-5]\d)|([01]\d|2[0-3])\.([0-5]\d))(?=\s|$)/i;
const TOMORROW = /(^|\s)yarın(?=\s|$)/i;
const EXAM_NAMES = /(^|\s)(tyt|ayt|yks)(?=\s|$)/gi;
const ROUTINE_PREFIX = /^rutin\s*\|\s*/;

/** Kopyalanan listelerdeki madde işareti. "1. Ünite" gibi sayılar başlığın parçasıdır. */
const BULLET = /^\s*[-–—•*▪◦·☐□]\s+/;

const collapse = (text: string): string => text.replace(/\s+/g, " ").trim();
const lower = (text: string): string => text.toLocaleLowerCase("tr");

function tidyTitle(text: string): string {
  const title = collapse(text)
    .replace(/^[\s|]+|[\s|]+$/g, "")
    .replace(EXAM_NAMES, (match) => match.toUpperCase());
  return (title.charAt(0).toLocaleUpperCase("tr") + title.slice(1)).slice(0, MAX_TITLE_LENGTH);
}

function takeDuration(text: string): { rest: string; minutes: number | null } {
  const match = text.match(DURATION);
  if (!match) return { rest: text, minutes: null };
  const amount = Number(match[2].replace(",", "."));
  const minutes = Math.round(lower(match[3]).startsWith("s") ? amount * 60 : amount);
  return {
    rest: text.replace(DURATION, "$1 "),
    minutes: minutes > 0 ? Math.min(minutes, MINUTES_IN_DAY) : null,
  };
}

function takeTime(text: string): { rest: string; minute: number | null } {
  const match = text.match(TIME);
  if (!match) return { rest: text, minute: null };
  const minute = Number(match[2] ?? match[4]) * 60 + Number(match[3] ?? match[5]);
  return { rest: text.replace(TIME, " "), minute };
}

/** Tek satırı göreve çevirir. Süre saatten önce ayrılır ki "1.5 saat" saat sanılmasın. */
export function parseTask(
  line: string,
  openDay: Day,
  today: Day,
  subjects: readonly Subject[] = DEFAULT_SUBJECTS,
): TaskDraft | null {
  const text = collapse(line);
  if (!text) return null;

  const duration = takeDuration(text);
  const time = takeTime(duration.rest);
  const isTomorrow = TOMORROW.test(time.rest);
  const title = tidyTitle(time.rest.replace(TOMORROW, " "));
  const day = isTomorrow ? addDays(today, 1) : openDay;

  // Yalnızca "2 saat" ya da "yarın" yazıldıysa yazı kaybolmasın, başlık olsun.
  if (!title) {
    return {
      title: tidyTitle(text) || text,
      day: openDay,
      startMinute: null,
      durationMinutes: null,
      subject: DEFAULT_SUBJECT,
      isRoutine: false,
    };
  }
  return {
    title,
    day,
    startMinute: time.minute,
    durationMinutes: duration.minutes,
    subject: guessSubject(title, subjects),
    isRoutine: ROUTINE_PREFIX.test(lower(title)),
  };
}

/** Satırda süreden başka bir şey yoksa dakikasını verir. */
function durationOnly(line: string): number | null {
  const { rest, minutes } = takeDuration(collapse(line));
  return minutes !== null && !rest.trim() ? minutes : null;
}

export function parseList(
  text: string,
  openDay: Day,
  today: Day,
  subjects: readonly Subject[] = DEFAULT_SUBJECTS,
): TaskDraft[] {
  return text.split(/\r\n|\r|\n/).reduce<TaskDraft[]>((drafts, rawLine) => {
    const line = rawLine.replace(BULLET, "");
    const minutes = durationOnly(line);
    const previous = drafts.at(-1);
    if (minutes !== null && previous && previous.durationMinutes === null) {
      return [...drafts.slice(0, -1), { ...previous, durationMinutes: minutes }];
    }
    const draft = parseTask(line, openDay, today, subjects);
    return draft ? [...drafts, draft] : drafts;
  }, []);
}

/** "Rutin | Paragraf | Çöz" → ana ad ve kalan ayrıntı. */
export function splitTitle(title: string): { main: string; rest: string } {
  const parts = title.split("|").map((part) => part.trim()).filter(Boolean);
  const visible = parts.length > 1 && lower(parts[0]) === "rutin" ? parts.slice(1) : parts;
  return { main: visible[0] ?? title, rest: visible.slice(1).join(", ") };
}

/** Aynı görevi iki kez eklememek için karşılaştırma anahtarı. */
export function normalizeTitle(title: string): string {
  return collapse(lower(title)).replace(ROUTINE_PREFIX, "").replace(/\s*\|\s*/g, "|");
}

/** Her taslak için: o günde zaten var mı ya da listede daha önce geçti mi? */
export function markDuplicates(drafts: TaskDraft[], dayItems: DayItem[]): boolean[] {
  const existing = new Set(dayItems.map((item) => normalizeTitle(item.title)));
  const keys = drafts.map((draft) => normalizeTitle(draft.title));
  return keys.map((key, i) => existing.has(key) || keys.indexOf(key) < i);
}
