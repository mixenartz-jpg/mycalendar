"use client";

import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight, LogOut, Tag } from "lucide-react";
import { Button, IconButton } from "@/components/ui/Button";
import { ThemeButton } from "@/components/ui/ThemeButton";
import { addDays, addMonths, formatDay, formatMonth, formatWeek, type Day } from "@/lib/dates";
import { VIEWS, type View } from "./useLocation";

const VIEW_LABELS: Record<View, string> = { gun: "Gün", hafta: "Hafta", ay: "Ay" };

interface TopBarProps {
  view: View;
  quickAdd: ReactNode;
  onView: (view: View) => void;
  onRoutines: () => void;
  onCategories: () => void;
  onSignOut: () => void;
}

export function TopBar({ view, quickAdd, onView, onRoutines, onCategories, onSignOut }: TopBarProps) {
  return (
    <header className="z-20 flex items-center gap-4 border-b border-line bg-bg px-6 py-3.5 max-desk:sticky max-desk:top-0 max-desk:flex-wrap max-desk:gap-2 max-desk:px-4 max-desk:py-3">
      {quickAdd}
      <div className="ml-auto flex items-center gap-1.5 max-desk:ml-0 max-desk:w-full">
        <Button variant="plain" onClick={onRoutines}>Rutinler</Button>
        <div role="group" aria-label="Görünüm" className="flex flex-1 rounded-[11px] bg-raised p-[3px]">
          {VIEWS.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={option === view}
              onClick={() => onView(option)}
              className={`min-h-9 flex-1 rounded-lg px-4 font-medium transition-colors duration-150 max-desk:min-h-10 max-desk:px-2 ${
                option === view ? "bg-accent text-on-accent" : "text-muted hover:text-ink"
              }`}
            >
              {VIEW_LABELS[option]}
            </button>
          ))}
        </div>
        <IconButton aria-label="Kategoriler ve renkler" onClick={onCategories}><Tag size={18} aria-hidden /></IconButton>
        <ThemeButton />
        <IconButton aria-label="Çıkış yap" onClick={onSignOut}><LogOut size={18} aria-hidden /></IconButton>
      </div>
    </header>
  );
}

const TITLES: Record<View, (day: Day) => string> = { gun: formatDay, hafta: formatWeek, ay: formatMonth };
const UNIT: Record<View, string> = { gun: "gün", hafta: "hafta", ay: "ay" };

function shift(view: View, day: Day, direction: 1 | -1): Day {
  if (view === "ay") return addMonths(day, direction);
  return addDays(day, direction * (view === "hafta" ? 7 : 1));
}

interface PeriodHeaderProps {
  view: View;
  day: Day;
  isCurrent: boolean;
  onDay: (day: Day) => void;
  onToday: () => void;
}

/** Tarih başlığı ve önceki/sonraki okları. */
export function PeriodHeader({ view, day, isCurrent, onDay, onToday }: PeriodHeaderProps) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h1 className="font-display text-[1.875rem] leading-tight font-bold tracking-tight max-desk:text-2xl">{TITLES[view](day)}</h1>
      <div className="flex items-center">
        {!isCurrent && <Button variant="plain" onClick={onToday}>Bugün</Button>}
        <IconButton aria-label={`Önceki ${UNIT[view]}`} onClick={() => onDay(shift(view, day, -1))}>
          <ChevronLeft size={20} aria-hidden />
        </IconButton>
        <IconButton aria-label={`Sonraki ${UNIT[view]}`} onClick={() => onDay(shift(view, day, 1))}>
          <ChevronRight size={20} aria-hidden />
        </IconButton>
      </div>
    </div>
  );
}
