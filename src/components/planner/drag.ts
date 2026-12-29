import type { DragEvent } from "react";
import type { DayItem } from "@/data/types";

export interface DragPayload {
  item: DayItem;
  /** Bloğun neresinden tutulduğu; bırakınca blok zıplamasın. */
  grabMinute: number;
}

/** Tarayıcı, sürükleme sürerken veriyi okutmaz; bu yüzden burada tutulur. */
let current: DragPayload | null = null;

export const currentDrag = (): DragPayload | null => current;

export function startDrag(event: DragEvent, item: DayItem, grabMinute = 0): void {
  current = { item, grabMinute };
  event.dataTransfer.effectAllowed = "move";
  event.dataTransfer.setData("text/plain", item.title);
}

export function endDrag(): void {
  current = null;
}

/** Rutin başka güne taşınamaz, yalnız kendi gününde saat alır. */
export function canDrop(payload: DragPayload | null, day: string): payload is DragPayload {
  return payload !== null && (payload.item.kind === "task" || payload.item.day === day);
}
