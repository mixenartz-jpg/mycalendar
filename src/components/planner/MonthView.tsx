"use client";

import type { ReactNode } from "react";
import { Star } from "lucide-react";
import type { DayItem } from "@/data/types";
import { dayOfMonth, formatDay, formatMinute, WEEKDAYS_SHORT, type Day } from "@/lib/dates";
import { splitByTime } from "@/lib/planner";
import { splitTitle } from "@/lib/parse-task";
import { occursOn } from "@/lib/special-days";
import { usePlannerContext } from "./PlannerContext";

const MAX_VISIBLE = 3;

function DayCell({ day, items, isOutside, onOpen }: { day: Day; items: DayItem[]; isOutside: boolean; onOpen: () => void }) {
  const { today, colorOf, specialDays } = usePlannerContext();
  const special = specialDays.filter((s) => occursOn(s, day));
  const { timed, untimed } = splitByTime(items);
  const ordered = [...timed, ...untimed];
  const visible = Math.max(1, MAX_VISIBLE - special.length);
  const hidden = ordered.length - visible;
  const done = items.filter((item) => item.done).length;
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`${formatDay(day)}, ${items.length} görev, ${done} yapıldı${special.map((s) => `, ${s.title}`).join("")}`}
      aria-current={day === today ? "date" : undefined}
      className={`flex min-h-0 min-w-0 flex-col gap-1 overflow-hidden border-t border-l border-line p-1.5 text-left text-[13px] transition-colors duration-150 hover:bg-hover max-desk:min-h-16 max-desk:items-center ${
        isOutside ? "bg-raised text-muted" : ""
      }`}
    >
      <span className={`grid h-6 min-w-6 shrink-0 place-items-center self-start rounded-full px-1 font-medium tabular-nums max-desk:self-center ${day === today ? "bg-accent text-on-accent" : ""}`}>
        {dayOfMonth(day)}
      </span>
      {special.map((s) => (
        <span key={s.id} className="flex w-full shrink-0 items-center gap-1 font-semibold text-accent max-desk:justify-center">
          <Star size={12} fill="currentColor" className="shrink-0" aria-hidden />
          <span className="truncate max-desk:hidden">{s.title}</span>
        </span>
      ))}
      {ordered.slice(0, visible).map((item) => (
        <span
          key={`${item.kind}-${item.id}`}
          data-color={colorOf(item)}
          className={`w-full shrink-0 truncate rounded-md bg-subject-soft px-1.5 py-0.5 max-desk:hidden ${item.done ? "text-muted line-through" : ""}`}
        >
          {item.startMinute !== null && <span className="mr-1 tabular-nums">{formatMinute(item.startMinute)}</span>}
          {splitTitle(item.title).main}
        </span>
      ))}
      {hidden > 0 && <span className="shrink-0 px-1.5 text-muted max-desk:hidden">+{hidden} daha</span>}
      {items.length > 0 && <span className="text-muted tabular-nums desk:hidden">{done}/{items.length}</span>}
    </button>
  );
}

interface MonthViewProps {
  days: { day: Day; items: DayItem[] }[];
  /** Gösterilen ayın içinden bir gün. */
  current: Day;
  header: ReactNode;
  onOpenDay: (day: Day) => void;
}

export function MonthView({ days, current, header, onOpenDay }: MonthViewProps) {
  return (
    <div className="flex min-h-0 flex-col">
      <div className="px-6 pt-6 pb-4 max-desk:px-4 max-desk:pt-5">{header}</div>
      <div className="grid grid-cols-7 pb-1.5 text-center text-sm text-muted" aria-hidden>
        {WEEKDAYS_SHORT.map((name) => <span key={name}>{name}</span>)}
      </div>
      <div className="grid min-h-0 flex-1 auto-rows-fr grid-cols-7">
        {days.map(({ day, items }) => (
          <DayCell
            key={day}
            day={day}
            items={items}
            isOutside={day.slice(0, 7) !== current.slice(0, 7)}
            onOpen={() => onOpenDay(day)}
          />
        ))}
      </div>
    </div>
  );
}
