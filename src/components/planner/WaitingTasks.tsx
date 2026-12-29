"use client";

import { useState, type ClipboardEvent, type FormEvent, type ReactNode } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Check } from "@/components/ui/Check";
import { inputClass } from "@/components/ui/Field";
import type { DayItem, Task } from "@/data/types";
import { relativeDay } from "@/lib/dates";
import { taskToItem } from "@/lib/planner";
import { endDrag, startDrag } from "./drag";
import { usePlannerContext } from "./PlannerContext";
import { ItemBody } from "./TaskRow";

/** "dün" → "Dün", "20 Aralık Pazar" olduğu gibi. */
const capitalize = (text: string): string => text.charAt(0).toLocaleUpperCase("tr") + text.slice(1);

function WaitingCard({ item }: { item: DayItem }) {
  const { today, toggleItem, openItem, placeItem } = usePlannerContext();
  return (
    <li
      draggable
      onDragStart={(event) => startDrag(event, item)}
      onDragEnd={endDrag}
      className="cursor-grab rounded-xl border border-line bg-bg p-3 transition-colors duration-150 hover:border-line-strong"
    >
      <div className="grid grid-cols-[24px_1fr] gap-2.5">
        <Check checked={item.done} label={item.title} onToggle={() => toggleItem(item)} />
        <ItemBody item={item} lead={item.day ? capitalize(relativeDay(item.day, today)) : undefined} />
      </div>
      <div className="mt-2.5 flex gap-1.5 pl-[34px]">
        <Button onClick={() => placeItem(item, today, null)}>Bugüne al</Button>
        <Button variant="plain" onClick={() => openItem(item)}>{item.day ? "Başka gün" : "Gün seç"}</Button>
      </div>
    </li>
  );
}

function SomedayInput({ onAdd }: { onAdd: (text: string) => Promise<boolean> }) {
  const [text, setText] = useState("");

  async function submit(value: string) {
    if (!value.trim()) return;
    setText("");
    const isSaved = await onAdd(value);
    // Kaydolmadıysa yazı kaybolmasın; bu arada yenisi yazıldıysa ona dokunma.
    if (!isSaved) setText((current) => current || value);
  }

  return (
    <form
      className="relative mb-2.5"
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        void submit(text);
      }}
    >
      <Plus size={16} strokeWidth={2.5} aria-hidden className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-accent" />
      <input
        aria-label="Bir ara yapılacak ekle"
        className={`${inputClass} pl-9`}
        placeholder="Şunu izle, şunu al"
        autoComplete="off"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onPaste={(event: ClipboardEvent) => {
          const pasted = event.clipboardData.getData("text");
          if (!/[\r\n]/.test(pasted.trim())) return;
          event.preventDefault();
          void submit(pasted);
        }}
      />
    </form>
  );
}

interface WaitingTasksProps {
  leftovers: Task[];
  someday: Task[];
  onAddSomeday: (text: string) => Promise<boolean>;
}

/** Güne yerleşmeyi bekleyen işler: geçmişten kalanlar ve günü belli olmayanlar. */
export function WaitingTasks({ leftovers, someday, onAddSomeday }: WaitingTasksProps) {
  const [tab, setTab] = useState<"leftovers" | "someday">("leftovers");
  const isSomeday = tab === "someday";
  const tasks = isSomeday ? someday : leftovers;

  const tabButton = (value: typeof tab, label: ReactNode, count: number) => (
    <button
      type="button"
      aria-pressed={tab === value}
      onClick={() => setTab(value)}
      className={`min-h-9 flex-1 rounded-lg px-2 font-semibold transition-colors duration-150 max-desk:min-h-11 ${
        tab === value ? "bg-bg text-ink ring-1 ring-line-strong" : "text-muted hover:text-ink"
      }`}
    >
      {label} {count > 0 && <span className="ml-0.5 font-normal text-muted tabular-nums">{count}</span>}
    </button>
  );

  return (
    <section aria-label="Bekleyen görevler">
      <div role="group" aria-label="Liste" className="mb-3 flex gap-1 rounded-[11px] bg-hover p-[3px]">
        {tabButton("leftovers", "Kalanlar", leftovers.length)}
        {tabButton("someday", "Bir ara", someday.length)}
      </div>
      {isSomeday && <SomedayInput onAdd={onAddSomeday} />}
      {tasks.length === 0 && (
        <p className="text-pretty text-muted">
          {isSomeday
            ? "Günü belli olmayan işlerini buraya yaz. Vakti gelince bir güne sürüklersin."
            : "Geride kalan görev yok. Gün bitince yapılmayanlar burada görünür."}
        </p>
      )}
      <ul className="grid gap-2">
        {tasks.map(taskToItem).map((item) => <WaitingCard key={item.id} item={item} />)}
      </ul>
    </section>
  );
}
