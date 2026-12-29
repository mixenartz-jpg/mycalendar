"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog, DialogFooter } from "@/components/ui/Dialog";
import { DurationSelect, Field, inputClass } from "@/components/ui/Field";
import type { DayItem, Task } from "@/data/types";
import { formatDay, formatMinute, isDay, type Day } from "@/lib/dates";
import { MAX_TITLE_LENGTH } from "@/lib/parse-task";
import { DEFAULT_SUBJECT, guessSubject } from "@/lib/subjects";
import type { TimeSpan } from "@/lib/timeline";
import { ColorPicker, SubjectSelect } from "./CategoryFields";
import { ChecklistEditor, withPendingItem } from "./ChecklistEditor";
import { usePlannerContext } from "./PlannerContext";

const MAX_NOTE_LENGTH = 5000;

export type TaskEdit = Pick<
  Task,
  "title" | "day" | "startMinute" | "durationMinutes" | "subject" | "isImportant" | "color" | "note" | "checklist"
>;

export function toMinute(value: string): number | null {
  const match = value.match(/^(\d{2}):(\d{2})/);
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

export const fromMinute = (minute: number | null): string => (minute === null ? "" : formatMinute(minute));

export function editOf(item: DayItem, today: Day): TaskEdit {
  const { title, day, startMinute, durationMinutes, subject, isImportant, color, note, checklist } = item;
  // Kalanlar'daki görev açılınca bugüne ve saatsiz olarak hazırlanır.
  const isLeftover = day !== null && day < today && !item.done && !item.isRoutine;
  return {
    title, durationMinutes, subject, isImportant, color, note, checklist,
    day: isLeftover ? today : day,
    startMinute: isLeftover ? null : startMinute,
  };
}

export function newEdit(day: Day, span: TimeSpan): TaskEdit {
  return { title: "", day, ...span, subject: DEFAULT_SUBJECT, isImportant: false, color: null, note: "", checklist: [] };
}

interface TaskDialogProps {
  initial: TaskEdit;
  onSave: (edit: TaskEdit) => void;
  /** Yoksa pencere yeni görev içindir. */
  onDelete?: () => void;
  onClose: () => void;
}

export function TaskDialog({ initial, onSave, onDelete, onClose }: TaskDialogProps) {
  const { categories, colorOf } = usePlannerContext();
  const [edit, setEdit] = useState(initial);
  const [isSubjectChosen, setIsSubjectChosen] = useState(onDelete !== undefined);
  const change = (patch: Partial<TaskEdit>) => setEdit((old) => ({ ...old, ...patch }));

  function changeTitle(title: string) {
    const names = categories.map((category) => category.name);
    change(isSubjectChosen ? { title } : { title, subject: guessSubject(title, names) });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = edit.title.trim();
    if (!title || (edit.day !== null && !isDay(edit.day))) return;
    const checklist = withPendingItem(event.currentTarget, edit.checklist);
    onSave({ ...edit, title, checklist, startMinute: edit.day === null ? null : edit.startMinute });
  }

  return (
    <Dialog title={onDelete ? "Görevi düzenle" : "Yeni görev"} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Görev" className="col-span-2">
            <input
              className={inputClass}
              value={edit.title}
              maxLength={MAX_TITLE_LENGTH}
              required
              onChange={(event) => changeTitle(event.target.value)}
            />
          </Field>
          <Field label="Gün (boşsa Bir ara)">
            <input
              className={inputClass}
              type="date"
              value={edit.day ?? ""}
              onChange={(event) => change({ day: event.target.value || null })}
            />
          </Field>
          <Field label="Saat (boş kalabilir)">
            <input
              className={`${inputClass} disabled:opacity-60`}
              type="time"
              disabled={edit.day === null}
              value={edit.day === null ? "" : fromMinute(edit.startMinute)}
              onChange={(event) => change({ startMinute: toMinute(event.target.value) })}
            />
          </Field>
          <Field label="Süre">
            <DurationSelect value={edit.durationMinutes} onChange={(durationMinutes) => change({ durationMinutes })} />
          </Field>
          <Field label="Kategori">
            <SubjectSelect
              value={edit.subject}
              onChange={(subject) => {
                setIsSubjectChosen(true);
                change({ subject });
              }}
            />
          </Field>
          <div className="col-span-2">
            <ColorPicker
              value={edit.color}
              inherited={colorOf({ color: null, subject: edit.subject })}
              onChange={(color) => change({ color })}
            />
          </div>
          <div className="col-span-2">
            <ChecklistEditor value={edit.checklist} onChange={(checklist) => change({ checklist })} />
          </div>
          <Field label="Not" className="col-span-2">
            <textarea
              className={`${inputClass} min-h-16 resize-y`}
              placeholder="Adres, bağlantı, açıklama"
              maxLength={MAX_NOTE_LENGTH}
              value={edit.note}
              onChange={(event) => change({ note: event.target.value })}
            />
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
          {onDelete && <Button variant="danger" className="mr-auto" onClick={onDelete}>Sil</Button>}
          <Button variant="plain" onClick={onClose}>Vazgeç</Button>
          <Button type="submit">{onDelete ? "Kaydet" : "Ekle"}</Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}

interface RoutineDayDialogProps {
  item: DayItem;
  day: Day;
  onSaveTime: (startMinute: number | null, durationMinutes: number | null) => void;
  onSkip: () => void;
  onEditRoutine: () => void;
  onClose: () => void;
}

/** Rutinin tek gününü değiştirir; diğer günlere dokunmaz. */
export function RoutineDayDialog({ item, day, onSaveTime, onSkip, onEditRoutine, onClose }: RoutineDayDialogProps) {
  const [startMinute, setStartMinute] = useState(item.startMinute);
  const [durationMinutes, setDurationMinutes] = useState(item.durationMinutes);
  return (
    <Dialog title={item.title} description={`Yalnız ${formatDay(day)} için değişir.`} onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSaveTime(startMinute, durationMinutes);
        }}
      >
        <div className="grid grid-cols-2 gap-3">
          <Field label="Saat (boş kalabilir)">
            <input
              className={inputClass}
              type="time"
              value={fromMinute(startMinute)}
              onChange={(event) => setStartMinute(toMinute(event.target.value))}
            />
          </Field>
          <Field label="Süre">
            <DurationSelect emptyLabel="Rutindeki süre" value={durationMinutes} onChange={setDurationMinutes} />
          </Field>
        </div>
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
