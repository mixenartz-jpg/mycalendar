"use client";

import { ListChecks, NotepadText, Star } from "lucide-react";
import { Check } from "@/components/ui/Check";
import type { DayItem } from "@/data/types";
import { formatDuration, formatMinute } from "@/lib/dates";
import { splitTitle } from "@/lib/parse-task";
import type { Color, Subject } from "@/lib/subjects";
import { endDrag, startDrag } from "./drag";
import { usePlannerContext } from "./PlannerContext";

export function SubjectTag({ subject, color }: { subject: Subject; color: Color }) {
  return (
    <span data-color={color} className="inline-flex items-center gap-1.5">
      <span className="size-[9px] rounded-[3px] bg-subject" aria-hidden />
      {subject}
    </span>
  );
}

interface ItemBodyProps {
  item: DayItem;
  /** Dersin önünde duran kısa bilgi: saat aralığı ya da kaldığı gün. */
  lead?: string;
  isCompact?: boolean;
  /** Dar sütun: başlık ve saat; dersi zaten bloğun rengi söyler. */
  isNarrow?: boolean;
}

export function ItemBody({ item, lead, isCompact = false, isNarrow = false }: ItemBodyProps) {
  const { openItem, colorOf } = usePlannerContext();
  const { main, rest } = splitTitle(item.title);
  return (
    <button type="button" className="min-w-0 text-left" onClick={() => openItem(item)}>
      <span
        className={`block ${isCompact ? "truncate" : "wrap-anywhere"} ${
          item.done ? "text-muted line-through decoration-faint" : "font-medium"
        }`}
      >
        {item.isImportant && (
          <Star size={14} fill="currentColor" className="mr-1.5 inline align-[-1px] text-accent" aria-label="Önemli" />
        )}
        {main}
      </span>
      {!isCompact && !isNarrow && rest && <span className="block text-sm wrap-anywhere text-muted">{rest}</span>}
      {!isCompact && (
        <span className="mt-0.5 flex flex-wrap gap-x-3 text-[13px] text-muted">
          {lead && <span className="tabular-nums">{lead}</span>}
          {!isNarrow && <SubjectTag subject={item.subject} color={colorOf(item)} />}
          {!isNarrow && item.isRoutine && <span>Rutin</span>}
          {item.checklist.length > 0 && (
            <span className="inline-flex items-center gap-1 tabular-nums">
              <ListChecks size={14} aria-label="Maddeler" />
              {item.checklist.filter((entry) => entry.done).length}/{item.checklist.length}
            </span>
          )}
          {!isNarrow && item.note && <NotepadText size={14} aria-label="Notu var" className="self-center" />}
        </span>
      )}
    </button>
  );
}

export function timeRange(item: DayItem): string | undefined {
  if (item.startMinute === null) return undefined;
  const start = formatMinute(item.startMinute);
  return item.durationMinutes ? `${start} - ${formatMinute(item.startMinute + item.durationMinutes)}` : start;
}

export function TaskRow({ item }: { item: DayItem }) {
  const { toggleItem } = usePlannerContext();
  return (
    <li
      draggable
      onDragStart={(event) => startDrag(event, item)}
      onDragEnd={endDrag}
      className="grid cursor-grab grid-cols-[24px_1fr_auto] items-start gap-3 rounded-b-[10px] px-2.5 py-3 transition-colors duration-150 hover:bg-raised [&+&]:border-t [&+&]:border-line"
    >
      <Check checked={item.done} label={item.title} onToggle={() => toggleItem(item)} />
      <ItemBody item={item} lead={timeRange(item)} />
      <span className="text-sm whitespace-nowrap text-muted tabular-nums">{formatDuration(item.durationMinutes)}</span>
    </li>
  );
}
