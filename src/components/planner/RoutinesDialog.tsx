"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog, DialogFooter } from "@/components/ui/Dialog";
import { DurationSelect, Field, inputClass } from "@/components/ui/Field";
import type { NewRoutine, PlannerActions } from "@/data/mutations";
import type { Routine } from "@/data/types";
import { formatDuration, formatMinute, WEEKDAYS_SHORT } from "@/lib/dates";
import { DEFAULT_SUBJECT, guessSubject } from "@/lib/subjects";
import { MAX_TITLE_LENGTH } from "@/lib/parse-task";
import { ColorPicker, SubjectSelect } from "./CategoryFields";
import { usePlannerContext } from "./PlannerContext";
import { fromMinute, toMinute } from "./TaskDialog";
import { SubjectTag } from "./TaskRow";

const EVERY_DAY = [1, 2, 3, 4, 5, 6, 7];
const EMPTY: NewRoutine = {
  title: "", subject: DEFAULT_SUBJECT, color: null, startMinute: null, durationMinutes: null, weekdays: EVERY_DAY,
};

function describeDays(weekdays: number[]): string {
  if (weekdays.length === 7) return "Her gün";
  return [...weekdays].sort((a, b) => a - b).map((day) => WEEKDAYS_SHORT[day - 1]).join(", ");
}

function WeekdayPicker({ value, onChange }: { value: number[]; onChange: (value: number[]) => void }) {
  const chip = (isOn: boolean) =>
    `min-h-9 rounded-lg border px-2.5 text-sm font-medium transition-colors duration-150 max-desk:min-h-11 ${
      isOn ? "border-accent bg-accent text-on-accent" : "border-line-strong hover:border-accent"
    }`;
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium text-muted">Hangi günler?</legend>
      <div className="flex flex-wrap gap-1.5">
        {EVERY_DAY.map((day) => {
          const isOn = value.includes(day);
          return (
            <button
              key={day}
              type="button"
              aria-pressed={isOn}
              className={chip(isOn)}
              onClick={() => onChange(isOn ? value.filter((d) => d !== day) : [...value, day])}
            >
              {WEEKDAYS_SHORT[day - 1]}
            </button>
          );
        })}
        <button type="button" className="min-h-9 px-2 text-sm font-medium text-accent hover:underline" onClick={() => onChange(EVERY_DAY)}>
          Her gün
        </button>
      </div>
    </fieldset>
  );
}

interface RoutineFormProps {
  initial: NewRoutine;
  isNew: boolean;
  onSave: (routine: NewRoutine) => Promise<boolean>;
  onRemove: () => void;
  onCancel: () => void;
}

function RoutineForm({ initial, isNew, onSave, onRemove, onCancel }: RoutineFormProps) {
  const { categories, colorOf } = usePlannerContext();
  const [routine, setRoutine] = useState(initial);
  const [isSubjectChosen, setIsSubjectChosen] = useState(!isNew);
  const [isSaving, setIsSaving] = useState(false);
  const change = (patch: Partial<NewRoutine>) => setRoutine((old) => ({ ...old, ...patch }));

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const title = routine.title.trim();
    if (!title || routine.weekdays.length === 0) return;
    setIsSaving(true);
    const isSaved = await onSave({ ...routine, title });
    if (!isSaved) setIsSaving(false);
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-3">
      <Field label="Rutin">
        <input
          className={inputClass}
          value={routine.title}
          maxLength={MAX_TITLE_LENGTH}
          required
          placeholder="Spor, kitap okuma"
          onChange={(event) => {
            const title = event.target.value;
            change(isSubjectChosen ? { title } : { title, subject: guessSubject(title, categories.map((category) => category.name)) });
          }}
        />
      </Field>
      <WeekdayPicker value={routine.weekdays} onChange={(weekdays) => change({ weekdays })} />
      {routine.weekdays.length === 0 && <p className="text-sm text-danger">En az bir gün seç.</p>}
      <div className="grid grid-cols-3 gap-3 max-desk:grid-cols-2">
        <Field label="Saat (boş kalabilir)">
          <input
            className={inputClass}
            type="time"
            value={fromMinute(routine.startMinute)}
            onChange={(event) => change({ startMinute: toMinute(event.target.value) })}
          />
        </Field>
        <Field label="Süre">
          <DurationSelect value={routine.durationMinutes} onChange={(durationMinutes) => change({ durationMinutes })} />
        </Field>
        <Field label="Kategori">
          <SubjectSelect
            value={routine.subject}
            onChange={(subject) => {
              setIsSubjectChosen(true);
              change({ subject });
            }}
          />
        </Field>
      </div>
      <ColorPicker
        value={routine.color}
        inherited={colorOf({ color: null, subject: routine.subject })}
        onChange={(color) => change({ color })}
      />
      {!isNew && <p className="text-sm text-muted">Değişiklik bugünden itibaren geçerli olur, geçmiş günler aynı kalır.</p>}
      <DialogFooter>
        {!isNew && <Button variant="danger" className="mr-auto" onClick={onRemove}>Rutini kaldır</Button>}
        <Button variant="plain" onClick={onCancel}>Vazgeç</Button>
        <Button type="submit" disabled={isSaving || routine.weekdays.length === 0}>Kaydet</Button>
      </DialogFooter>
    </form>
  );
}

function RoutineList({ routines, onOpen, onNew, onClose }: {
  routines: Routine[];
  onOpen: (id: string) => void;
  onNew: () => void;
  onClose: () => void;
}) {
  const { colorOf } = usePlannerContext();
  return (
    <>
      {routines.length === 0 && (
        <p className="text-muted">Henüz rutin yok. Eklediğin rutin, seçtiğin günlerin listesine kendiliğinden düşer.</p>
      )}
      <ul className="-mx-2.5 divide-y divide-line">
        {routines.map((routine) => (
          <li key={routine.id}>
            <button
              type="button"
              className="w-full rounded-lg px-2.5 py-3 text-left transition-colors duration-150 hover:bg-raised"
              onClick={() => onOpen(routine.id)}
            >
              <span className="block font-medium wrap-anywhere">{routine.title}</span>
              <span className="mt-0.5 flex flex-wrap gap-x-3 text-[13px] text-muted">
                <span>{describeDays(routine.weekdays)}</span>
                {routine.startMinute !== null && <span>{formatMinute(routine.startMinute)}</span>}
                {routine.durationMinutes && <span>{formatDuration(routine.durationMinutes)}</span>}
                <SubjectTag subject={routine.subject} color={colorOf(routine)} />
              </span>
            </button>
          </li>
        ))}
      </ul>
      <DialogFooter>
        <Button variant="plain" onClick={onClose}>Kapat</Button>
        <Button onClick={onNew}>Rutin ekle</Button>
      </DialogFooter>
    </>
  );
}

interface RoutinesDialogProps {
  routines: Routine[];
  actions: PlannerActions;
  /** Doğrudan bu rutinin düzenlemesi açılır. */
  initialId?: string;
  onClose: () => void;
}

export function RoutinesDialog({ routines, actions, initialId, onClose }: RoutinesDialogProps) {
  const { today } = usePlannerContext();
  const [openId, setOpenId] = useState<string | null>(initialId ?? null);
  const active = routines.filter((routine) => routine.endDay === null || routine.endDay > today);
  const editing = active.find((routine) => routine.id === openId);
  const isForm = openId === "new" || editing !== undefined;

  async function save(routine: NewRoutine): Promise<boolean> {
    const isSaved = await (editing ? actions.editRoutine(editing.id, routine) : actions.addRoutine(routine));
    if (isSaved) setOpenId(null);
    return isSaved;
  }

  return (
    <Dialog title={isForm ? (editing ? "Rutini düzenle" : "Rutin ekle") : "Rutinler"} onClose={onClose}>
      {isForm ? (
        <RoutineForm
          key={openId}
          initial={editing ?? EMPTY}
          isNew={!editing}
          onSave={save}
          onRemove={() => {
            if (editing) void actions.removeRoutine(editing.id);
            setOpenId(null);
          }}
          onCancel={() => setOpenId(null)}
        />
      ) : (
        <RoutineList routines={active} onOpen={setOpenId} onNew={() => setOpenId("new")} onClose={onClose} />
      )}
    </Dialog>
  );
}
