"use client";

import { useSearchParams } from "next/navigation";
import { isDay, type Day } from "@/lib/dates";

export const VIEWS = ["gun", "hafta", "ay"] as const;
export type View = (typeof VIEWS)[number];

const isView = (value: string | null): value is View => (VIEWS as readonly (string | null)[]).includes(value);

/** Görünüm ve gün adreste durur: ?gorunum=hafta&gun=2026-12-29. Gün yoksa bugündür. */
export function useLocation(today: Day): { view: View; day: Day; go: (next: { view?: View; day?: Day }) => void } {
  const params = useSearchParams();
  const rawView = params.get("gorunum");
  const rawDay = params.get("gun");
  const view = isView(rawView) ? rawView : "gun";
  const day = isDay(rawDay) ? rawDay : today;

  function go(next: { view?: View; day?: Day }) {
    const nextView = next.view ?? view;
    const nextDay = next.day ?? day;
    const query = new URLSearchParams();
    if (nextView !== "gun") query.set("gorunum", nextView);
    // Bugün adrese yazılmaz ki gece yarısı sayfa yeni güne geçebilsin.
    if (nextDay !== today) query.set("gun", nextDay);
    const search = query.toString();
    window.history.pushState(null, "", search ? `?${search}` : window.location.pathname);
  }

  return { view, day, go };
}
