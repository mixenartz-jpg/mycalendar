import type { DayItem } from "@/data/types";
import { MINUTES_IN_DAY } from "./dates";

export const DEFAULT_START = 360;
export const DEFAULT_DURATION = 30;
const SNAP = 15;

/** Çizelgedeki yer. `top` ve `height` dakika cinsindendir. */
export interface Placed {
  item: DayItem;
  top: number;
  height: number;
  lane: number;
  lanes: number;
}

interface Span {
  item: DayItem;
  start: number;
  end: number;
}

function toSpan(item: DayItem): Span {
  const start = item.startMinute ?? 0;
  return { item, start, end: Math.min(start + (item.durationMinutes ?? DEFAULT_DURATION), MINUTES_IN_DAY) };
}

export function gridStart(items: DayItem[]): number {
  const earliest = Math.min(DEFAULT_START, ...items.flatMap((item) => item.startMinute ?? []));
  return Math.floor(earliest / 60) * 60;
}

/** Birbirine değen görevleri aynı kümede toplar. */
function clusters(spans: Span[]): Span[][] {
  return spans.reduce<Span[][]>((groups, span) => {
    const current = groups.at(-1);
    const overlaps = current?.some((other) => span.start < other.end);
    return current && overlaps ? [...groups.slice(0, -1), [...current, span]] : [...groups, [span]];
  }, []);
}

function placeCluster(cluster: Span[], startMinute: number): Placed[] {
  const laneEnds: number[] = [];
  const lanes = cluster.map((span) => {
    const free = laneEnds.findIndex((end) => end <= span.start);
    const lane = free === -1 ? laneEnds.length : free;
    laneEnds[lane] = span.end;
    return lane;
  });
  return cluster.map((span, i) => ({
    item: span.item,
    top: span.start - startMinute,
    height: span.end - span.start,
    lane: lanes[i],
    lanes: laneEnds.length,
  }));
}

export function placeItems(items: DayItem[], startMinute: number): Placed[] {
  const spans = items
    .filter((item) => item.startMinute !== null)
    .map(toSpan)
    .sort((a, b) => a.start - b.start || b.end - a.end);
  return clusters(spans).flatMap((cluster) => placeCluster(cluster, startMinute));
}

export function snapMinute(rawMinute: number, durationMinutes: number | null, startMinute: number): number {
  const latest = MINUTES_IN_DAY - (durationMinutes ?? DEFAULT_DURATION);
  const snapped = Math.round(rawMinute / SNAP) * SNAP;
  return Math.max(startMinute, Math.min(snapped, Math.floor(latest / SNAP) * SNAP));
}
