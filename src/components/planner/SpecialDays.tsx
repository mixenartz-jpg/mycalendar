"use client";

import { useState, type FormEvent } from "react";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Dialog, DialogFooter } from "@/components/ui/Dialog";
import { Field, inputClass } from "@/components/ui/Field";
import type { PlannerActions } from "@/data/mutations";
import type { SpecialDay } from "@/data/types";
import { formatDay, formatShortDay, isDay, type Day } from "@/lib/dates";
import { formatDaysLeft, occursOn, upcoming } from "@/lib/special-days";
import { usePlannerContext } from "./PlannerContext";

const VISIBLE = 2;
const MAX_TITLE_LENGTH = 100;

/** Tarihin altındaki satır: açık günün kendisi ve sıradaki en yakın ikisi. */
export function SpecialDaysStrip({ day, onOpen }: { day: Day; onOpen: () => void }) {
  const { today, specialDays } = usePlannerContext();
  const next = upcoming(specialDays, today).slice(0, VISIBLE);
  const onThisDay = specialDays.filter((special) => occursOn(special, day) && !next.some((n) => n.special.id === special.id));
  const entries = [
    ...onThisDay.map((special) => ({ special, text: "" })),
    ...next.map(({ special, daysLeft }) => ({ special, text: formatDaysLeft(daysLeft) })),
  ];
  return (
    <button
      type="button"
      onClick={onOpen}
      className="-ml-2 mt-1 flex min-h-9 max-w-full flex-wrap items-center gap-x-4 rounded-lg px-2 text-left text-muted transition-colors duration-150 hover:bg-hover hover:text-ink max-desk:min-h-11"
    >
      {entries.map(({ special, text }) => (
        <span key={special.id} className="inline-flex min-w-0 items-center gap-1.5">
          <Star size={13} fill="currentColor" className="shrink-0 text-accent" aria-hidden />
          <span className="truncate">{special.title}</span>
          {text && <strong className="font-semibold whitespace-nowrap text-ink tabular-nums">{text}</strong>}
        </span>
      ))}
      {entries.length === 0 && (
        <span className="inline-flex items-center gap-1.5"><Star size={13} aria-hidden /> Önemli gün ekle</span>
      )}
    </button>
  );
}

interface SpecialDayFormProps {
  initial: SpecialDay;
  isNew: boolean;
  onSave: (special: SpecialDay) => void;
  onDelete: () => void;
  onCancel: () => void;
}

function SpecialDayForm({ initial, isNew, onSave, onDelete, onCancel }: SpecialDayFormProps) {
  const [special, setSpecial] = useState(initial);
  const change = (patch: Partial<SpecialDay>) => setSpecial((old) => ({ ...old, ...patch }));

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const title = special.title.trim();
    if (title && isDay(special.day)) onSave({ ...special, title });
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-3">
      <Field label="Ne günü?">
        <input
          className={inputClass}
          value={special.title}
          maxLength={MAX_TITLE_LENGTH}
          required
          placeholder="TYT, annemin doğum günü"
          onChange={(event) => change({ title: event.target.value })}
        />
      </Field>
      <Field label="Tarih">
        <input className={inputClass} type="date" required value={special.day} onChange={(event) => change({ day: event.target.value })} />
      </Field>
      <label className="flex min-h-11 items-center gap-2.5 font-medium">
        <input
          type="checkbox"
          className="size-5 accent-accent"
          checked={special.isYearly}
          onChange={(event) => change({ isYearly: event.target.checked })}
        />
        Her yıl tekrarla
      </label>
      <DialogFooter>
        {!isNew && <Button variant="danger" className="mr-auto" onClick={onDelete}>Sil</Button>}
        <Button variant="plain" onClick={onCancel}>Vazgeç</Button>
        <Button type="submit">Kaydet</Button>
      </DialogFooter>
    </form>
  );
}

export function SpecialDaysDialog({ actions, onClose }: { actions: PlannerActions; onClose: () => void }) {
  const { today, specialDays } = usePlannerContext();
  const [open, setOpen] = useState<SpecialDay | null>(null);
  const isNew = open !== null && !specialDays.some((special) => special.id === open.id);
  const next = upcoming(specialDays, today);
  const past = specialDays.filter((special) => !next.some((n) => n.special.id === special.id));
  const rows = [
    ...next.map(({ special, day, daysLeft }) => ({ special, date: formatDay(day), left: formatDaysLeft(daysLeft) })),
    ...past.map((special) => ({ special, date: `${formatShortDay(special.day)} ${special.day.slice(0, 4)}`, left: "geçti" })),
  ];

  return (
    <Dialog title={open ? (isNew ? "Önemli gün ekle" : "Önemli günü düzenle") : "Önemli günler"} onClose={onClose}>
      {open ? (
        <SpecialDayForm
          key={open.id}
          initial={open}
          isNew={isNew}
          onCancel={() => setOpen(null)}
          onSave={(special) => {
            setOpen(null);
            void actions.saveSpecialDay(special);
          }}
          onDelete={() => {
            setOpen(null);
            void actions.deleteSpecialDay(open.id);
          }}
        />
      ) : (
        <>
          {rows.length === 0 && <p className="text-muted">Sınavını ya da bir doğum gününü ekle, kaç gün kaldığını burada gör.</p>}
          <ul className="-mx-2.5 divide-y divide-line">
            {rows.map(({ special, date, left }) => (
              <li key={special.id}>
                <button
                  type="button"
                  className="flex w-full items-center gap-3 rounded-lg px-2.5 py-3 text-left transition-colors duration-150 hover:bg-raised"
                  onClick={() => setOpen(special)}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium wrap-anywhere">{special.title}</span>
                    <span className="text-[13px] text-muted">{date}{special.isYearly && ", her yıl"}</span>
                  </span>
                  <strong className="font-semibold whitespace-nowrap tabular-nums">{left}</strong>
                </button>
              </li>
            ))}
          </ul>
          <DialogFooter>
            <Button variant="plain" onClick={onClose}>Kapat</Button>
            <Button onClick={() => setOpen({ id: crypto.randomUUID(), title: "", day: today, isYearly: false })}>Gün ekle</Button>
          </DialogFooter>
        </>
      )}
    </Dialog>
  );
}
