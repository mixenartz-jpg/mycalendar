"use client";

import { useEffect, useRef, useState, type DragEvent } from "react";
import { Check } from "@/components/ui/Check";
import type { DayItem } from "@/data/types";
import { formatMinute, MINUTES_IN_DAY, type Day } from "@/lib/dates";
import { DEFAULT_DURATION, gridStart, placeItems, snapMinute, type Placed } from "@/lib/timeline";
import { canDrop, currentDrag, endDrag, startDrag } from "./drag";
import { usePlannerContext } from "./PlannerContext";
import { ItemBody, timeRange } from "./TaskRow";

const HOUR_PX = 56;
const PX_PER_MINUTE = HOUR_PX / 60;
/** Bundan kısa bloklarda yalnız başlık sığar. */
const COMPACT_PX = 48;
const MIN_BLOCK_PX = 26;

function Block({ placed, isNarrow }: { placed: Placed; isNarrow: boolean }) {
  const { toggleItem } = usePlannerContext();
  const { item, top, height, lane, lanes } = placed;
  const heightPx = Math.max(height * PX_PER_MINUTE - 3, MIN_BLOCK_PX);
  const isCompact = heightPx < COMPACT_PX;
  return (
    <div
      draggable
      data-subject={item.subject}
      title={isNarrow ? `${timeRange(item)} ${item.title}` : undefined}
      onDragStart={(event) => {
        const offset = event.clientY - event.currentTarget.getBoundingClientRect().top;
        startDrag(event, item, offset / PX_PER_MINUTE);
      }}
      onDragEnd={endDrag}
      className={`absolute grid cursor-grab grid-cols-[24px_1fr] overflow-hidden rounded-[10px] border border-subject/40 bg-subject-soft transition-colors duration-150 hover:border-subject ${
        isCompact ? "items-center py-0" : "items-start py-1.5"
      } ${isNarrow ? "gap-1.5 px-1.5" : "gap-2.5 px-2.5"}`}
      style={{
        top: top * PX_PER_MINUTE + 1,
        height: heightPx,
        left: `${(lane / lanes) * 100}%`,
        width: `calc(${100 / lanes}% - 3px)`,
      }}
    >
      <Check checked={item.done} label={item.title} onToggle={() => toggleItem(item)} />
      <ItemBody item={item} lead={timeRange(item)} isCompact={isCompact} isNarrow={isNarrow} />
    </div>
  );
}

interface TimeColumnProps {
  day: Day;
  items: DayItem[];
  startMinute: number;
  isNarrow: boolean;
}

function TimeColumn({ day, items, startMinute, isNarrow }: TimeColumnProps) {
  const { today, minute, placeItem } = usePlannerContext();
  const [ghost, setGhost] = useState<{ minute: number; duration: number } | null>(null);

  function minuteAt(event: DragEvent<HTMLDivElement>, grabMinute: number, duration: number | null): number {
    const y = event.clientY - event.currentTarget.getBoundingClientRect().top;
    return snapMinute(startMinute + y / PX_PER_MINUTE - grabMinute, duration, startMinute);
  }

  return (
    <div
      className={`relative ${isNarrow ? "border-l border-line px-0.5" : ""} ${isNarrow && day === today ? "bg-accent-soft/40" : ""}`}
      onDragOver={(event) => {
        const payload = currentDrag();
        if (!canDrop(payload, day)) return;
        event.preventDefault();
        const duration = payload.item.durationMinutes;
        const next = minuteAt(event, payload.grabMinute, duration);
        setGhost((old) => (old?.minute === next ? old : { minute: next, duration: duration ?? DEFAULT_DURATION }));
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setGhost(null);
      }}
      onDrop={(event) => {
        const payload = currentDrag();
        setGhost(null);
        if (!canDrop(payload, day)) return;
        event.preventDefault();
        endDrag();
        placeItem(payload.item, day, minuteAt(event, payload.grabMinute, payload.item.durationMinutes));
      }}
    >
      <div className="relative h-full">
        {placeItems(items, startMinute).map((placed) => (
          <Block key={`${placed.item.kind}-${placed.item.id}`} placed={placed} isNarrow={isNarrow} />
        ))}
        {ghost && (
          <div
            className="pointer-events-none absolute inset-x-0 z-10 rounded-[10px] border-2 border-dashed border-accent bg-accent-soft/80 px-2.5 py-0.5 font-semibold text-accent-strong tabular-nums"
            style={{
              top: (ghost.minute - startMinute) * PX_PER_MINUTE,
              height: Math.max(Math.min(ghost.duration, MINUTES_IN_DAY - ghost.minute) * PX_PER_MINUTE, MIN_BLOCK_PX),
            }}
          >
            {formatMinute(ghost.minute)}
          </div>
        )}
        {day === today && minute >= startMinute && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 z-10 border-t-2 border-danger before:absolute before:-top-1.5 before:-left-1 before:size-2.5 before:rounded-full before:bg-danger"
            style={{ top: (minute - startMinute) * PX_PER_MINUTE }}
          />
        )}
      </div>
    </div>
  );
}

interface TimeGridProps {
  days: { day: Day; items: DayItem[] }[];
  /** Yüklenince görünmesi istenen dakika. */
  focusMinute: number;
}

/** Saat çizelgesi. Gün görünümünde tek, Hafta görünümünde yedi sütun. */
export function TimeGrid({ days, focusMinute }: TimeGridProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const startMinute = gridStart(days.flatMap(({ items }) => items));
  const hours = Array.from({ length: (MINUTES_IN_DAY - startMinute) / 60 + 1 }, (_, i) => startMinute + i * 60);
  const isNarrow = days.length > 1;

  const scrollTop = Math.max(0, (focusMinute - startMinute - 90) * PX_PER_MINUTE);
  const initialScrollTop = useRef(scrollTop);
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = initialScrollTop.current;
  }, []);

  return (
    <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto">
      <div className={`relative ${isNarrow ? "" : "pr-5"} pl-[70px]`} style={{ marginBlock: 14 }}>
        {hours.map((hour) => (
          <div
            key={hour}
            className={`absolute left-[70px] border-t border-line ${isNarrow ? "right-0" : "right-5"}`}
            style={{ top: (hour - startMinute) * PX_PER_MINUTE }}
          >
            <span className="absolute -top-2.5 right-full mr-3 text-[13px] text-muted tabular-nums">
              {formatMinute(hour)}
            </span>
          </div>
        ))}
        <div
          className="grid"
          style={{
            height: (MINUTES_IN_DAY - startMinute) * PX_PER_MINUTE,
            gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))`,
          }}
        >
          {days.map(({ day, items }) => (
            <TimeColumn key={day} day={day} items={items} startMinute={startMinute} isNarrow={isNarrow} />
          ))}
        </div>
      </div>
    </div>
  );
}
