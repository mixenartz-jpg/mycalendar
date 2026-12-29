"use client";

import { DurationSelect, Field, inputClass } from "@/components/ui/Field";
import type { DayLog as DayLogData } from "@/data/types";
import type { LogDraft } from "@/data/useDayLogDrafts";
import type { Day } from "@/lib/dates";

const HALF_HOURS = Array.from({ length: 33 }, (_, i) => i * 30);
const MAX_NOTE_LENGTH = 5000;

interface DayLogProps {
  day: Day;
  saved: DayLogData | undefined;
  draft: LogDraft | undefined;
  onChange: (log: DayLogData) => void;
  onFlush: () => void;
}

export function DayLog({ day, saved, draft, onChange, onFlush }: DayLogProps) {
  const log = draft?.log ?? saved ?? { day, note: "", studyMinutes: null, screenMinutes: null };
  return (
    <div className="mt-8 grid grid-cols-2 gap-3.5 border-t border-line pt-5" onBlur={onFlush}>
      <Field label="Günün notu" className="col-span-2">
        <textarea
          className={`${inputClass} min-h-20 resize-y`}
          placeholder="Bugün nasıl geçti?"
          maxLength={MAX_NOTE_LENGTH}
          value={log.note}
          onChange={(event) => onChange({ ...log, note: event.target.value })}
        />
      </Field>
      <Field label="Çalışma süresi">
        <DurationSelect
          options={HALF_HOURS}
          value={log.studyMinutes}
          onChange={(studyMinutes) => onChange({ ...log, studyMinutes })}
        />
      </Field>
      <Field label="Ekran süresi">
        <DurationSelect
          options={HALF_HOURS}
          value={log.screenMinutes}
          onChange={(screenMinutes) => onChange({ ...log, screenMinutes })}
        />
      </Field>
      {draft?.hasFailed && (
        <p role="alert" className="col-span-2 text-sm font-medium text-danger">
          Kaydedilmedi.{" "}
          <button type="button" className="underline underline-offset-4" onClick={onFlush}>Tekrar dene</button>
        </p>
      )}
    </div>
  );
}
