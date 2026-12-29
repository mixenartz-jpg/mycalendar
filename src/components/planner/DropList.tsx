"use client";

import { useState, type ReactNode } from "react";
import type { Day } from "@/lib/dates";
import { canDrop, currentDrag, endDrag } from "./drag";
import { usePlannerContext } from "./PlannerContext";

/** Saatsiz görevlerin listesi. Üstüne bırakılan görevin saati silinir. */
export function DropList({ day, className = "", children }: { day: Day; className?: string; children: ReactNode }) {
  const { placeItem } = usePlannerContext();
  const [isOver, setIsOver] = useState(false);
  return (
    <ul
      className={`rounded-xl transition-colors duration-150 ${isOver ? "bg-accent-soft" : ""} ${className}`}
      onDragOver={(event) => {
        if (!canDrop(currentDrag(), day)) return;
        event.preventDefault();
        setIsOver(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsOver(false);
      }}
      onDrop={(event) => {
        const payload = currentDrag();
        setIsOver(false);
        if (!canDrop(payload, day)) return;
        event.preventDefault();
        endDrag();
        placeItem(payload.item, day, null);
      }}
    >
      {children}
    </ul>
  );
}
