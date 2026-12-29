"use client";

import type { ReactNode } from "react";
import type { DayItem } from "@/data/types";
import { formatDuration, type Day } from "@/lib/dates";
import { splitByTime } from "@/lib/planner";
import { DEFAULT_START } from "@/lib/timeline";
import { DropList } from "./DropList";
import { usePlannerContext } from "./PlannerContext";
import { TaskRow } from "./TaskRow";
import { TimeGrid } from "./TimeGrid";

function Progress({ items }: { items: DayItem[] }) {
  if (items.length === 0) return null;
  const done = items.filter((item) => item.done).length;
  return (
    <div className="mt-3.5 mb-6 flex items-center gap-3.5">
      <div className="flex flex-1 gap-1" aria-hidden>
        {items.map((item, i) => (
          <span
            key={`${item.kind}-${item.id}`}
            className={`h-2 flex-1 rounded transition-colors duration-200 ${i < done ? "bg-accent" : "bg-line"}`}
          />
        ))}
      </div>
      <strong className="font-semibold tabular-nums">{done} / {items.length} görev</strong>
    </div>
  );
}

const itemKey = (item: DayItem): string => `${item.kind}-${item.id}`;

interface DayViewProps {
  day: Day;
  items: DayItem[];
  header: ReactNode;
  log: ReactNode;
}

export function DayView({ day, items, header, log }: DayViewProps) {
  const { today, minute } = usePlannerContext();
  const { untimed, timed } = splitByTime(items);
  const total = timed.reduce((sum, item) => sum + (item.durationMinutes ?? 0), 0);
  const focusMinute = day === today ? minute : (timed[0]?.startMinute ?? DEFAULT_START);

  return (
    <div className="grid min-h-0 grid-cols-2 max-desk:block">
      <section className="overflow-y-auto px-8 pt-6 pb-8 max-desk:px-4 max-desk:pt-5">
        {header}
        <Progress items={items} />
        <h2 className="mt-5 mb-1.5 font-semibold">Gün içinde, saati yok</h2>
        <DropList day={day} className="-mx-2.5 min-h-16">
          {untimed.map((item) => <TaskRow key={itemKey(item)} item={item} />)}
          {untimed.length === 0 && (
            <li className="px-2.5 py-4 text-muted">Saatsiz görev yok. Yukarıdaki kutuya yazınca buraya düşer.</li>
          )}
        </DropList>
        {timed.length > 0 && (
          <div className="mt-7 desk:hidden">
            <h2 className="mb-1.5 font-semibold">Saatli</h2>
            <ul className="-mx-2.5">{timed.map((item) => <TaskRow key={itemKey(item)} item={item} />)}</ul>
          </div>
        )}
        {log}
      </section>

      <section aria-labelledby="saatli" className="flex min-h-0 flex-col border-l border-line max-desk:hidden">
        <div className="flex justify-between gap-3 border-b border-line px-6 pt-6 pb-3.5">
          <h2 id="saatli" className="font-semibold">Saatli</h2>
          <p className="text-sm text-muted">
            {total > 0 ? `Toplam ${formatDuration(total)}` : "Saat vermek için görevi buraya sürükle"}
          </p>
        </div>
        <TimeGrid key={day} days={[{ day, items: timed }]} focusMinute={focusMinute} />
      </section>
    </div>
  );
}
