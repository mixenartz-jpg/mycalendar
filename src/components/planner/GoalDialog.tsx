"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog, DialogFooter } from "@/components/ui/Dialog";
import { Field, inputClass } from "@/components/ui/Field";
import type { Goal } from "@/data/types";
import type { Day } from "@/lib/dates";
import { formatPeriod, periodLabel, periodOptions } from "@/lib/goal-periods";
import { MAX_TITLE_LENGTH } from "@/lib/parse-task";
import { withProgress } from "@/lib/planner";
import { usePlannerContext } from "./PlannerContext";

export interface GoalTarget {
  period: Goal["period"];
  periodStart: Day;
  goal?: Goal;
}

const MAX_COUNT = 1_000_000;

/** Boş ya da geçersiz yazı → null. */
function toCount(value: string, min: number): number | null {
  const count = Number(value);
  return value.trim() && Number.isInteger(count) && count >= min && count <= MAX_COUNT ? count : null;
}

interface GoalDialogProps {
  target: GoalTarget;
  onSave: (goal: Goal) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export function GoalDialog({ target: { period, periodStart, goal }, onSave, onDelete, onClose }: GoalDialogProps) {
  const { today } = usePlannerContext();
  const [start, setStart] = useState(periodStart);
  const [title, setTitle] = useState(goal?.title ?? "");
  const [target, setTarget] = useState(goal?.target?.toString() ?? "");
  const [progress, setProgress] = useState(String(goal?.progress ?? 0));
  const [step, setStep] = useState(String(goal?.step ?? 10));

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const base: Goal = {
      id: goal?.id ?? crypto.randomUUID(),
      period,
      periodStart: start,
      title: title.trim(),
      target: toCount(target, 1),
      progress: toCount(progress, 0) ?? 0,
      step: toCount(step, 1) ?? 10,
      doneAt: goal?.doneAt ?? null,
    };
    if (base.title) onSave(withProgress(base, base.progress, new Date()));
  }

  const scope = period === "week" ? "Haftalık" : "Aylık";
  return (
    <Dialog title={goal ? "Hedefi düzenle" : `${scope} hedef ekle`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="grid gap-3">
        <Field label="Hedef">
          <input
            className={inputClass}
            value={title}
            maxLength={MAX_TITLE_LENGTH}
            required
            placeholder="Paragraf sorusu"
            onChange={(event) => setTitle(event.target.value)}
          />
        </Field>
        <Field label={period === "week" ? "Hangi hafta?" : "Hangi ay?"}>
          <select className={inputClass} value={start} onChange={(event) => setStart(event.target.value)}>
            {periodOptions(period, today, periodStart).map((option) => {
              const label = periodLabel(period, option, today);
              const dates = formatPeriod(period, option);
              return <option key={option} value={option}>{label === dates ? label : `${label} (${dates})`}</option>;
            })}
          </select>
        </Field>
        <Field label="Kaç tane? (sayılı değilse boş bırak)">
          <input
            className={inputClass}
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_COUNT}
            value={target}
            placeholder="300"
            onChange={(event) => setTarget(event.target.value)}
          />
        </Field>
        {target && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Şu ana kadar">
              <input className={inputClass} type="number" inputMode="numeric" min={0} max={MAX_COUNT} value={progress} onChange={(event) => setProgress(event.target.value)} />
            </Field>
            <Field label="Düğme kaçar artırsın?">
              <input className={inputClass} type="number" inputMode="numeric" min={1} max={MAX_COUNT} value={step} onChange={(event) => setStep(event.target.value)} />
            </Field>
          </div>
        )}
        <DialogFooter>
          {goal && <Button variant="danger" className="mr-auto" onClick={() => onDelete(goal.id)}>Sil</Button>}
          <Button variant="plain" onClick={onClose}>Vazgeç</Button>
          <Button type="submit">Kaydet</Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
