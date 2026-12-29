"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Day } from "@/lib/dates";
import type { DayLog } from "./types";

const SAVE_DELAY_MS = 800;

export interface LogDraft {
  log: DayLog;
  hasFailed: boolean;
}

export interface DayLogDrafts {
  drafts: Record<Day, LogDraft>;
  change: (log: DayLog) => void;
  /** Bekleyen kaydı hemen gönderir. */
  flush: (day: Day) => void;
}

/**
 * Kaydedilmemiş gün bilgileri. Kayıt başarısız olursa ya da gün değişirse
 * yazı burada durur; ancak başarıyla kaydolunca silinir.
 */
export function useDayLogDrafts(saveLog: (log: DayLog) => Promise<boolean>): DayLogDrafts {
  const [drafts, setDrafts] = useState<Record<Day, LogDraft>>({});
  const latest = useRef(new Map<Day, DayLog>());
  const timers = useRef(new Map<Day, ReturnType<typeof setTimeout>>());

  const flush = useCallback(async (day: Day) => {
    clearTimeout(timers.current.get(day));
    timers.current.delete(day);
    const log = latest.current.get(day);
    if (!log) return;

    const isSaved = await saveLog(log);
    // Kayıt sürerken yeni bir şey yazıldıysa onun kendi zamanlayıcısı var.
    if (latest.current.get(day) !== log) return;
    if (isSaved) latest.current.delete(day);
    setDrafts((current) => {
      if (!isSaved) return { ...current, [day]: { log, hasFailed: true } };
      return Object.fromEntries(Object.entries(current).filter(([key]) => key !== day));
    });
  }, [saveLog]);

  const change = useCallback((log: DayLog) => {
    latest.current.set(log.day, log);
    setDrafts((current) => ({ ...current, [log.day]: { log, hasFailed: false } }));
    clearTimeout(timers.current.get(log.day));
    timers.current.set(log.day, setTimeout(() => void flush(log.day), SAVE_DELAY_MS));
  }, [flush]);

  const hasDrafts = Object.keys(drafts).length > 0;
  useEffect(() => {
    if (!hasDrafts) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasDrafts]);

  return { drafts, change, flush: (day) => void flush(day) };
}
