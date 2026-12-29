"use client";

import { useSyncExternalStore } from "react";
import { minuteIn, todayIn, type Day } from "@/lib/dates";

const TICK_MS = 15_000;
const MINUTE_MS = 60_000;

/** Dakikada bir değişen damga. Sekmeye dönünce de hemen bakılır. */
export const minuteStamp = (): number => Math.floor(Date.now() / MINUTE_MS);

function subscribe(onChange: () => void): () => void {
  const timer = setInterval(onChange, TICK_MS);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", onChange);
  };
}

/** Bugün ve şu anki dakika. Gece yarısı sekme açık olsa da yeni güne geçer. */
export function useClock(initialStamp: number): { today: Day; minute: number } {
  const stamp = useSyncExternalStore(subscribe, minuteStamp, () => initialStamp);
  const now = new Date(stamp * MINUTE_MS);
  return { today: todayIn(now), minute: minuteIn(now) };
}
