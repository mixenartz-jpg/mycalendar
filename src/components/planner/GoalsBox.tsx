"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { IconButton } from "@/components/ui/Button";
import { Check } from "@/components/ui/Check";
import type { PlannerActions } from "@/data/mutations";
import type { Goal } from "@/data/types";
import type { Day } from "@/lib/dates";
import { periodLabel, periodStartOf, shiftPeriod } from "@/lib/goal-periods";
import { bumpGoal } from "@/lib/planner";
import { GoalDialog, type GoalTarget } from "./GoalDialog";
import { usePlannerContext } from "./PlannerContext";

function GoalRow({ goal, onBump, onOpen }: { goal: Goal; onBump: () => void; onOpen: () => void }) {
  const isDone = goal.doneAt !== null;
  const titleClass = `min-w-0 flex-1 text-left wrap-anywhere ${isDone ? "text-muted line-through decoration-faint" : ""}`;
  if (goal.target === null) {
    return (
      <li className="flex items-center gap-2.5 py-2">
        <Check checked={isDone} label={goal.title} onToggle={onBump} />
        <button type="button" className={titleClass} onClick={onOpen}>{goal.title}</button>
      </li>
    );
  }
  return (
    <li className="py-2">
      <div className="flex items-center gap-2.5">
        <button type="button" className={titleClass} onClick={onOpen}>{goal.title}</button>
        <span className="text-[13px] whitespace-nowrap text-muted tabular-nums">{goal.progress} / {goal.target}</span>
        <button
          type="button"
          aria-label={`${goal.title}, ${goal.step} ekle`}
          onClick={onBump}
          className="min-h-8 min-w-10 rounded-lg border border-line-strong bg-bg px-2 text-[13px] font-semibold transition-colors duration-150 hover:border-accent hover:text-accent max-desk:min-h-11"
        >
          +{goal.step}
        </button>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded bg-line" aria-hidden>
        <div
          className="h-full origin-left bg-accent transition-transform duration-250 ease-out-expo"
          style={{ transform: `scaleX(${Math.min(goal.progress / goal.target, 1)})` }}
        />
      </div>
    </li>
  );
}

interface GoalSectionProps {
  period: Goal["period"];
  title: string;
  goals: Goal[];
  day: Day;
  actions: PlannerActions;
}

function GoalSection({ period, title, goals, day, actions }: GoalSectionProps) {
  const { today } = usePlannerContext();
  const [open, setOpen] = useState<GoalTarget | null>(null);
  const base = periodStartOf(period, day);
  // Takvimde başka döneme geçilince hedefler de onu izler.
  const [browsed, setBrowsed] = useState({ base, start: base });
  const start = browsed.base === base ? browsed.start : base;
  const show = (next: Day) => setBrowsed({ base, start: next });
  const unit = period === "week" ? "hafta" : "ay";
  const list = goals.filter((goal) => goal.period === period && goal.periodStart === start);

  return (
    <section aria-label={title} className="mt-6">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">{title}</h2>
        <IconButton aria-label={`${title}, yeni ekle`} onClick={() => setOpen({ period, periodStart: start })}>
          <Plus size={18} aria-hidden />
        </IconButton>
      </div>
      <div className="-ml-2.5 flex items-center text-muted">
        <IconButton aria-label={`Hedeflerde önceki ${unit}`} onClick={() => show(shiftPeriod(period, start, -1))}>
          <ChevronLeft size={16} aria-hidden />
        </IconButton>
        <span aria-live="polite" className="min-w-24 text-center text-sm">{periodLabel(period, start, today)}</span>
        <IconButton aria-label={`Hedeflerde sonraki ${unit}`} onClick={() => show(shiftPeriod(period, start, 1))}>
          <ChevronRight size={16} aria-hidden />
        </IconButton>
      </div>
      {list.length === 0 && <p className="text-muted">Henüz hedef yok.</p>}
      <ul className="divide-y divide-line">
        {list.map((goal) => (
          <GoalRow
            key={goal.id}
            goal={goal}
            onBump={() => void actions.saveGoal(bumpGoal(goal, new Date()))}
            onOpen={() => setOpen({ period, periodStart: start, goal })}
          />
        ))}
      </ul>
      {open && (
        <GoalDialog
          target={open}
          onClose={() => setOpen(null)}
          onSave={(goal) => {
            setOpen(null);
            show(goal.periodStart);
            void actions.saveGoal(goal);
          }}
          onDelete={(id) => {
            setOpen(null);
            void actions.deleteGoal(id);
          }}
        />
      )}
    </section>
  );
}

interface GoalsBoxProps {
  goals: Goal[];
  day: Day;
  actions: PlannerActions;
}

export function GoalsBox(props: GoalsBoxProps) {
  return (
    <>
      <GoalSection period="week" title="Haftanın hedefleri" {...props} />
      <GoalSection period="month" title="Ayın hedefleri" {...props} />
    </>
  );
}
