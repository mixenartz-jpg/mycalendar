"use client";

import { useEffect, useRef, useState, type DragEvent, type PointerEvent } from "react";
import { Check } from "@/components/ui/Check";
import type { DayItem } from "@/data/types";
import { formatMinute, MINUTES_IN_DAY, type Day } from "@/lib/dates";
import {
  DEFAULT_DURATION, gridStart, placeItems, resizeEnd, resizeStart, snapMinute, spanBetween, type Placed, type TimeSpan,
} from "@/lib/timeline";
import { canDrop, currentDrag, endDrag, startDrag } from "./drag";
import { usePlannerContext } from "./PlannerContext";
import { ItemBody, timeRange } from "./TaskRow";

const HOUR_PX = 56;
const PX_PER_MINUTE = HOUR_PX / 60;
/** Bundan kısa bloklarda yalnız başlık sığar. */
const COMPACT_PX = 48;
const MIN_BLOCK_PX = 26;
/** Fare bundan az oynadıysa çekme değil tıklamadır. */
const CLICK_MINUTES = 6;
const NEW_TASK_MINUTES = 60;

type Edge = "start" | "end";

/** Fare sütunun neresindeyse o dakika. Sütun kaydırılsa da doğru kalır. */
function minuteAtY(column: Element, clientY: number, startMinute: number): number {
  return startMinute + (clientY - column.getBoundingClientRect().top) / PX_PER_MINUTE;
}

const spanText = ({ startMinute, durationMinutes }: TimeSpan): string =>
  `${formatMinute(startMinute)} - ${formatMinute(startMinute + durationMinutes)}`;

interface ResizeHandleProps {
  edge: Edge;
  /** Basıldığı yerden beri kaç dakika oynadı. */
  onMove: (deltaMinutes: number) => void;
  onEnd: () => void;
  onCancel: () => void;
}

/** Bloğun üst ya da alt kenarı. Klavyeyle aynı iş görev penceresinden yapılır. */
function ResizeHandle({ edge, onMove, onEnd, onCancel }: ResizeHandleProps) {
  const grab = useRef({ minute: 0, hasMoved: false });
  return (
    <div
      aria-hidden
      data-edge={edge}
      className={`absolute inset-x-0 z-10 h-[7px] cursor-ns-resize ${edge === "start" ? "top-0" : "bottom-0"}`}
      // Tarayıcının kendi sürüklemesi (bloğu taşıma) başlamasın.
      onMouseDown={(event) => event.preventDefault()}
      onPointerDown={(event) => {
        // Dokunmatikte sayfa kaydırılırken saat kazara değişmesin.
        if (event.button !== 0 || event.pointerType === "touch") return;
        event.stopPropagation();
        event.currentTarget.setPointerCapture(event.pointerId);
        const column = event.currentTarget.closest("[data-column]");
        if (column) grab.current = { minute: minuteAtY(column, event.clientY, 0), hasMoved: false };
      }}
      onPointerMove={(event) => {
        if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
        const column = event.currentTarget.closest("[data-column]");
        if (!column) return;
        const delta = minuteAtY(column, event.clientY, 0) - grab.current.minute;
        // Titreyen bir tıklama saati değiştirmesin.
        if (!grab.current.hasMoved && Math.abs(delta) < CLICK_MINUTES) return;
        grab.current.hasMoved = true;
        onMove(delta);
      }}
      onPointerUp={onEnd}
      onPointerCancel={onCancel}
    />
  );
}

function Block({ placed, startMinute, isNarrow }: { placed: Placed; startMinute: number; isNarrow: boolean }) {
  const { toggleItem, colorOf, resizeItem } = usePlannerContext();
  const [resized, setResized] = useState<TimeSpan | null>(null);
  const { lane, lanes } = placed;
  const item = resized ? { ...placed.item, ...resized } : placed.item;
  const top = resized ? resized.startMinute - startMinute : placed.top;
  const height = resized ? resized.durationMinutes : placed.height;
  const heightPx = Math.max(height * PX_PER_MINUTE - 3, MIN_BLOCK_PX);
  const isCompact = heightPx < COMPACT_PX;

  async function commit() {
    if (!resized) return;
    const { startMinute: oldStart, durationMinutes: oldDuration } = placed.item;
    if (resized.startMinute !== oldStart || resized.durationMinutes !== oldDuration) {
      await resizeItem(placed.item, resized);
    }
    // Kayıt sürerken yeniden çekildiyse yeni çekişe dokunma.
    setResized((current) => (current === resized ? null : current));
  }

  function handle(edge: Edge) {
    const start = placed.top + startMinute;
    // Gece yarısını aşan blok ekranda kesik görünür; üst kenarda gerçek bitiş korunur.
    const fullEnd = start + (placed.item.durationMinutes ?? DEFAULT_DURATION);
    return (
      <ResizeHandle
        edge={edge}
        onMove={(delta) => setResized(edge === "end"
          ? resizeEnd(start, start + placed.height + delta)
          : resizeStart(fullEnd, start + delta, startMinute))}
        onEnd={() => void commit()}
        onCancel={() => setResized(null)}
      />
    );
  }

  return (
    <div
      draggable
      data-color={colorOf(item)}
      title={isNarrow ? `${timeRange(item)} ${item.title}` : undefined}
      onDragStart={(event) => {
        const offset = event.clientY - event.currentTarget.getBoundingClientRect().top;
        startDrag(event, placed.item, offset / PX_PER_MINUTE);
      }}
      onDragEnd={endDrag}
      className={`absolute grid cursor-grab grid-cols-[24px_1fr] overflow-hidden rounded-[10px] border bg-subject-soft transition-colors duration-150 hover:border-subject ${
        resized ? "z-20 border-subject" : "border-subject/40"
      } ${isCompact ? "items-center py-0" : "items-start py-1.5"} ${isNarrow ? "gap-1.5 px-1.5" : "gap-2.5 px-2.5"}`}
      style={{
        top: top * PX_PER_MINUTE + 1,
        height: heightPx,
        left: `${(lane / lanes) * 100}%`,
        width: `calc(${100 / lanes}% - 3px)`,
      }}
    >
      {handle("start")}
      <Check checked={item.done} label={item.title} onToggle={() => toggleItem(item)} />
      <ItemBody item={item} lead={timeRange(item)} isCompact={isCompact} isNarrow={isNarrow} />
      {handle("end")}
      {resized && (
        <span className="pointer-events-none absolute right-1.5 bottom-1 rounded-md bg-ink px-1.5 text-[13px] font-semibold text-white tabular-nums">
          {spanText(resized)}
        </span>
      )}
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
  const { today, minute, placeItem, openNew } = usePlannerContext();
  /** Boş yerde basılan nokta ve farenin şu anki yeri. */
  const [draft, setDraft] = useState<{ from: number; to: number } | null>(null);
  const [ghost, setGhost] = useState<{ minute: number; duration: number } | null>(null);

  function minuteAt(event: DragEvent<HTMLDivElement>, grabMinute: number, duration: number | null): number {
    return snapMinute(minuteAtY(event.currentTarget, event.clientY, startMinute) - grabMinute, duration, startMinute);
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    // Dokunmatikte çizelge kaydırılır; yeni görev yalnız fareyle çekilir.
    const isEmptySpot = !(event.target as Element).closest("[draggable]");
    if (event.button !== 0 || event.pointerType !== "mouse" || !isEmptySpot) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const at = minuteAtY(event.currentTarget, event.clientY, startMinute);
    setDraft({ from: at, to: at });
  }

  function handlePointerUp() {
    if (!draft) return;
    setDraft(null);
    const isClick = Math.abs(draft.to - draft.from) < CLICK_MINUTES;
    openNew(day, isClick
      ? resizeEnd(spanBetween(draft.from, draft.from, startMinute).startMinute, draft.from + NEW_TASK_MINUTES)
      : spanBetween(draft.from, draft.to, startMinute));
  }

  const draftSpan = draft && spanBetween(draft.from, draft.to, startMinute);

  return (
    <div
      data-column
      onPointerDown={handlePointerDown}
      onPointerMove={(event) => {
        if (!draft) return;
        setDraft({ ...draft, to: minuteAtY(event.currentTarget, event.clientY, startMinute) });
      }}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => setDraft(null)}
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
          <Block key={`${placed.item.kind}-${placed.item.id}`} placed={placed} startMinute={startMinute} isNarrow={isNarrow} />
        ))}
        {draftSpan && (
          <div
            className="pointer-events-none absolute inset-x-0 z-10 rounded-[10px] border-2 border-accent bg-accent-soft/80 px-2.5 py-0.5 text-sm font-semibold text-accent-strong tabular-nums"
            style={{
              top: (draftSpan.startMinute - startMinute) * PX_PER_MINUTE,
              height: Math.max(draftSpan.durationMinutes * PX_PER_MINUTE, MIN_BLOCK_PX),
            }}
          >
            {spanText(draftSpan)}
          </div>
        )}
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
