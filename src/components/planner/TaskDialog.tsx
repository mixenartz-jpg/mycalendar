"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog, DialogFooter } from "@/components/ui/Dialog";
import { DurationSelect, Field, inputClass, SubjectSelect } from "@/components/ui/Field";
import type { DayItem, Task } from "@/data/types";
import { formatDay, formatMinute, isDay } from "@/lib/dates";
import { MAX_TITLE_LENGTH } from "@/lib/parse-task";
import { usePlannerContext } from "./PlannerContext";

export type TaskEdit = Pick<Task, "title" | "day" | "startMinute" | "durationMinutes" | "subject" | "isImportant">;

export function toMinute(value: string): number | null {
  const match = value.match(/^(\d{2}):(\d{2})/);
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

export const fromMinute = (minute: number | null): string => (minute === null ? "" : formatMinute(minute));

interface TaskDialogProps {
  item: DayItem;
  onSave: (edit: TaskEdit) => void;
  onDelete: () => void;
  onClose: () => void;
}

export function TaskDialog({ item, onSave, onDelete, onClose }: TaskDialogProps) {
  const { today } = usePlannerContext();
  // Kalanlar'daki görev açılınca bugüne ve saatsiz olarak hazırlanır.
  const isLeftover = item.day < today && !item.done && !item.isRoutine;
  const [edit, setEdit] = useState<TaskEdit>({
    title: item.title,
    day: isLeftover ? today : item.day,
    startMinute: isLeftover ? null : item.startMinute,
    durationMinutes: item.durationMinutes,
    subject: item.subject,
    isImportant: item.isImportant,
  });
  const change = (patch: Partial<TaskEdit>) => setEdit((old) => ({ ...old, ...patch }));

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const title = edit.title.trim();
    if (title && isDay(edit.day)) onSave({ ...edit, title });
  }

  return (
    <Dialog title="Görevi düzenle" onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Görev" className="col-span-2">
            <input
              className={inputClass}
              value={edit.title}
              maxLength={MAX_TITLE_LENGTH}
              required
              onChange={(event) => change({ title: event.target.value })}
            />
          </Field>
          <Field label="Gün">
            <input
              className={inputClass}
              type="date"
              value={edit.day}
              required
              onChange={(event) => change({ day: event.target.value })}
            />
          </Field>
          <Field label="Saat (boş kalabilir)">
            <input
              className={inputClass}
              type="time"
              value={fromMinute(edit.startMinute)}
              onChange={(event) => change({ startMinute: toMinute(event.target.value) })}
            />
          </Field>
          <Field label="Süre">
            <DurationSelect value={edit.durationMinutes} onChange={(durationMinutes) => change({ durationMinutes })} />
          </Field>
          <Field label="Ders">
            <SubjectSelect value={edit.subject} onChange={(subject) => change({ subject })} />
          </Field>
          <label className="col-span-2 flex min-h-11 items-center gap-2.5 font-medium">
            <input
              type="checkbox"
              className="size-5 accent-accent"
              checked={edit.isImportant}
              onChange={(event) => change({ isImportant: event.target.checked })}
            />
            Önemli
          </label>
        </div>
        <DialogFooter>
          <Button variant="danger" className="mr-auto" onClick={onDelete}>Sil</Button>
          <Button variant="plain" onClick={onClose}>Vazgeç</Button>
          <Button type="submit">Kaydet</Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}

interface RoutineDayDialogProps {
  item: DayItem;
  onSaveTime: (startMinute: number | null) => void;
  onSkip: () => void;
  onEditRoutine: () => void;
  onClose: () => void;
}

/** Rutinin tek gününü değiştirir; diğer günlere dokunmaz. */
export function RoutineDayDialog({ item, onSaveTime, onSkip, onEditRoutine, onClose }: RoutineDayDialogProps) {
  const [startMinute, setStartMinute] = useState(item.startMinute);
  return (
    <Dialog title={item.title} description={`Yalnız ${formatDay(item.day)} için değişir.`} onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSaveTime(startMinute);
        }}
      >
        <Field label="Saat (boş kalabilir)">
          <input
            className={inputClass}
            type="time"
            value={fromMinute(startMinute)}
            onChange={(event) => setStartMinute(toMinute(event.target.value))}
          />
        </Field>
        <button type="button" className="mt-4 min-h-9 font-medium text-accent underline-offset-4 hover:underline" onClick={onEditRoutine}>
          Rutinin kendisini düzenle
        </button>
        <DialogFooter>
          <Button variant="danger" className="mr-auto" onClick={onSkip}>Bu günü atla</Button>
          <Button variant="plain" onClick={onClose}>Vazgeç</Button>
          <Button type="submit">Kaydet</Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
