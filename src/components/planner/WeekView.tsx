"use client";

import type { ReactNode } from "react";
import { Star } from "lucide-react";
import { Check } from "@/components/ui/Check";
import type { DayItem } from "@/data/types";
import { dayOfMonth, formatDay, isoWeekday, WEEKDAYS_SHORT, type Day } from "@/lib/dates";
import { splitByTime } from "@/lib/planner";
import { occursOn } from "@/lib/special-days";
import { DEFAULT_START } from "@/lib/timeline";
import { endDrag, startDrag } from "./drag";
import { DropList } from "./DropList";
import { usePlannerContext } from "./PlannerContext";
import { ItemBody, TaskRow } from "./TaskRow";
import { TimeGrid } from "./TimeGrid";

function UntimedChip({ item }: { item: DayItem }) {
  const { toggleItem, colorOf } = usePlannerContext();
  return (
    <li
      draggable
      title={item.title}
      data-color={colorOf(item)}
      onDragStart={(event) => startDrag(event, item)}
      onDragEnd={endDrag}
      className="grid min-h-8 cursor-grab grid-cols-[24px_1fr] items-center gap-1.5 rounded-lg bg-subject-soft px-1.5 text-sm"
    >
      <Check checked={item.done} label={item.title} onToggle={() => toggleItem(item)} />
      <ItemBody item={item} isCompact />
    </li>
  );
}

function SpecialNames({ titles }: { titles: string[] }) {
  return titles.map((title) => (
    <p key={title} title={title} className="mb-1 flex items-center gap-1 px-1 text-sm font-semibold text-accent">
      <Star size={12} fill="currentColor" className="shrink-0" aria-hidden />
      <span className="truncate">{title}</span>
    </p>
  ));
}

interface WeekViewProps {
  days: { day: Day; items: DayItem[] }[];
  header: ReactNode;
  onOpenDay: (day: Day) => void;
}

export function WeekView({ days, header, onOpenDay }: WeekViewProps) {
  const { today, minute, specialDays } = usePlannerContext();
  const specialOn = (day: Day) => specialDays.filter((s) => occursOn(s, day)).map((s) => s.title);
  const split = days.map(({ day, items }) => ({ day, items, ...splitByTime(items) }));
  const hasToday = days.some(({ day }) => day === today);
  const starts = split.flatMap(({ timed }) => timed[0]?.startMinute ?? []);
  const focusMinute = hasToday ? minute : Math.min(...starts, DEFAULT_START + 240);

  return (
    <div className="flex min-h-0 flex-col">
      <div className="px-6 pt-6 pb-4 max-desk:px-4 max-desk:pt-5">{header}</div>

      <div className="flex min-h-0 flex-1 flex-col max-desk:hidden">
        <div className="grid grid-cols-[70px_repeat(7,minmax(0,1fr))] border-b border-line [scrollbar-gutter:stable] overflow-y-auto max-h-[40%] min-h-32">
          <div aria-hidden />
          {split.map(({ day, untimed }) => (
            <div key={day} className={`flex min-w-0 flex-col border-l border-line px-1 pb-2 ${day === today ? "bg-accent-soft/40" : ""}`}>
              <button
                type="button"
                aria-label={formatDay(day)}
                aria-current={day === today ? "date" : undefined}
                onClick={() => onOpenDay(day)}
                className="mb-1 flex min-h-10 items-center justify-center gap-1.5 rounded-lg text-sm font-medium transition-colors duration-150 hover:bg-hover"
              >
                <span className="text-muted">{WEEKDAYS_SHORT[isoWeekday(day) - 1]}</span>
                <span className={`grid min-w-7 place-items-center rounded-full px-1 py-0.5 tabular-nums ${day === today ? "bg-accent text-on-accent" : ""}`}>
                  {dayOfMonth(day)}
                </span>
              </button>
              <SpecialNames titles={specialOn(day)} />
              <DropList day={day} className="grid min-h-12 flex-1 content-start gap-1">
                {untimed.map((item) => <UntimedChip key={`${item.kind}-${item.id}`} item={item} />)}
              </DropList>
            </div>
          ))}
        </div>
        <TimeGrid key={days[0].day} days={split.map(({ day, timed }) => ({ day, items: timed }))} focusMinute={focusMinute} />
      </div>

      <div className="px-4 pb-8 desk:hidden">
        {split.map(({ day, untimed, timed }) => (
          <section key={day} aria-label={formatDay(day)} className="mb-5">
            <button type="button" className={`min-h-11 font-semibold ${day === today ? "text-accent" : ""}`} onClick={() => onOpenDay(day)}>
              {formatDay(day)}
            </button>
            <SpecialNames titles={specialOn(day)} />
            {untimed.length + timed.length === 0 && <p className="text-muted">Görev yok.</p>}
            <ul className="-mx-2.5">
              {[...timed, ...untimed].map((item) => <TaskRow key={`${item.kind}-${item.id}`} item={item} />)}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
