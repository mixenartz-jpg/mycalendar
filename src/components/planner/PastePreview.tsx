"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog, DialogFooter } from "@/components/ui/Dialog";
import { DurationSelect, Field, inputClass } from "@/components/ui/Field";
import { usePlanner } from "@/data/queries";
import { isDay, relativeDay, type Day } from "@/lib/dates";
import { markDuplicates, MAX_TITLE_LENGTH, parseList, type TaskDraft } from "@/lib/parse-task";
import { itemsForDay } from "@/lib/planner";
import { SubjectSelect } from "./CategoryFields";
import { usePlannerContext } from "./PlannerContext";

interface PreviewRow {
  draft: TaskDraft;
  /** Satırda "yarın" yazıyorsa o gün geçerlidir, üstteki seçim onu değiştirmez. */
  hasOwnDay: boolean;
  /** null → kullanıcı dokunmadı; tekrar değilse işaretli gelir. */
  choice: boolean | null;
}

function toRows(text: string, day: Day, today: Day, subjects: string[]): PreviewRow[] {
  return parseList(text, day, today, subjects).map((draft) => ({ draft, hasOwnDay: draft.day !== day, choice: null }));
}

interface PastePreviewProps {
  text: string;
  initialDay: Day;
  /** Kayıt başarılıysa true döner. */
  onAdd: (drafts: TaskDraft[]) => Promise<boolean>;
  onClose: () => void;
}

export function PastePreview({ text, initialDay, onAdd, onClose }: PastePreviewProps) {
  const { today, categories } = usePlannerContext();
  const [day, setDay] = useState(initialDay);
  const [rows, setRows] = useState(() => toRows(text, initialDay, today, categories.map((category) => category.name)));
  const [isSaving, setIsSaving] = useState(false);

  const safeDay = isDay(day) ? day : initialDay;
  const range = useMemo(() => ({ from: safeDay, to: safeDay }), [safeDay]);
  const { data } = usePlanner(range, today);
  const dayItems = itemsForDay(safeDay, data.tasks, data.routines, data.marks);
  const duplicates = markDuplicates(rows.map((row) => row.draft), dayItems)
    .map((isDuplicate, i) => isDuplicate && !rows[i].hasOwnDay);
  const isChosen = (row: PreviewRow, i: number) => row.choice ?? !duplicates[i];
  const chosenCount = rows.filter((row, i) => isChosen(row, i) && row.draft.title.trim()).length;

  const changeRow = (index: number, patch: Partial<PreviewRow>) =>
    setRows((old) => old.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!isDay(day) || chosenCount === 0) return;
    setIsSaving(true);
    const drafts = rows
      .filter((row, i) => isChosen(row, i) && row.draft.title.trim())
      .map(({ draft, hasOwnDay }) => ({ ...draft, title: draft.title.trim(), day: hasOwnDay ? draft.day : day }));
    const isSaved = await onAdd(drafts);
    if (!isSaved) setIsSaving(false);
  }

  return (
    <Dialog
      isWide
      title={`${rows.length} görev bulundu`}
      description="Yanlış ayrılan varsa düzelt, istemediğinin işaretini kaldır."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit}>
        <Field label="Hangi güne eklensin?" className="mb-4 max-w-52">
          <input className={inputClass} type="date" required value={day} onChange={(event) => setDay(event.target.value)} />
        </Field>
        <ul>
          {rows.map((row, i) => {
            const { draft } = row;
            const changeDraft = (patch: Partial<TaskDraft>) => changeRow(i, { draft: { ...draft, ...patch } });
            const chosen = isChosen(row, i);
            return (
              <li
                key={i}
                className="grid grid-cols-[24px_1fr_116px_128px] items-center gap-2.5 border-t border-line py-2 max-desk:grid-cols-[24px_1fr_1fr]"
              >
                <input
                  type="checkbox"
                  aria-label={`Ekle: ${draft.title}`}
                  className="size-5 accent-accent"
                  checked={chosen}
                  onChange={(event) => changeRow(i, { choice: event.target.checked })}
                />
                <input
                  aria-label="Görev"
                  className={`${inputClass} max-desk:col-span-2 ${chosen ? "" : "opacity-60"}`}
                  value={draft.title}
                  maxLength={MAX_TITLE_LENGTH}
                  onChange={(event) => changeDraft({ title: event.target.value })}
                />
                <div className="max-desk:col-start-2">
                  <DurationSelect
                    aria-label="Süre"
                    value={draft.durationMinutes}
                    onChange={(durationMinutes) => changeDraft({ durationMinutes })}
                  />
                </div>
                <SubjectSelect aria-label="Kategori" value={draft.subject} onChange={(subject) => changeDraft({ subject })} />
                {duplicates[i] && <p className="col-span-full col-start-2 text-[13px] text-muted">Zaten var</p>}
                {row.hasOwnDay && (
                  <p className="col-span-full col-start-2 text-[13px] text-muted">Eklenecek gün: {relativeDay(draft.day, today)}</p>
                )}
              </li>
            );
          })}
        </ul>
        <DialogFooter>
          <Button variant="plain" onClick={onClose}>Vazgeç</Button>
          <Button type="submit" disabled={isSaving || chosenCount === 0}>{chosenCount} görevi ekle</Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
