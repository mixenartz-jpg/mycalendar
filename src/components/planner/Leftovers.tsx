"use client";

import { Button } from "@/components/ui/Button";
import { Check } from "@/components/ui/Check";
import type { Task } from "@/data/types";
import { relativeDay } from "@/lib/dates";
import { taskToItem } from "@/lib/planner";
import { endDrag, startDrag } from "./drag";
import { usePlannerContext } from "./PlannerContext";
import { ItemBody } from "./TaskRow";

/** "dün" → "Dün", "20 Aralık Pazar" olduğu gibi. */
const capitalize = (text: string): string => text.charAt(0).toLocaleUpperCase("tr") + text.slice(1);

export function Leftovers({ tasks }: { tasks: Task[] }) {
  const { today, toggleItem, openItem, placeItem } = usePlannerContext();
  return (
    <section aria-labelledby="kalanlar">
      <h2 id="kalanlar" className="mb-2.5 font-semibold">
        Kalanlar {tasks.length > 0 && <span className="ml-1 font-normal text-muted tabular-nums">{tasks.length}</span>}
      </h2>
      {tasks.length === 0 && (
        <p className="text-pretty text-muted">Geride kalan görev yok. Gün bitince yapılmayanlar burada görünür.</p>
      )}
      <ul className="grid gap-2">
        {tasks.map(taskToItem).map((item) => (
          <li
            key={item.id}
            draggable
            onDragStart={(event) => startDrag(event, item)}
            onDragEnd={endDrag}
            className="cursor-grab rounded-xl border border-line bg-bg p-3 transition-colors duration-150 hover:border-line-strong"
          >
            <div className="grid grid-cols-[24px_1fr] gap-2.5">
              <Check checked={item.done} label={item.title} onToggle={() => toggleItem(item)} />
              <ItemBody item={item} lead={capitalize(relativeDay(item.day, today))} />
            </div>
            <div className="mt-2.5 flex gap-1.5 pl-[34px]">
              <Button onClick={() => placeItem(item, today, null)}>Bugüne al</Button>
              <Button variant="plain" onClick={() => openItem(item)}>Başka gün</Button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
