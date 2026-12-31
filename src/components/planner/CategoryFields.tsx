"use client";

import { Check } from "lucide-react";
import { inputClass, type SelectProps } from "@/components/ui/Field";
import { COLOR_NAMES, COLORS, type Color, type Subject } from "@/lib/subjects";
import { usePlannerContext } from "./PlannerContext";

export function SubjectSelect({ value, onChange, ...props }: SelectProps<Subject>) {
  const { categories } = usePlannerContext();
  const names = categories.map((category) => category.name);
  return (
    <select className={inputClass} value={value} onChange={(event) => onChange(event.target.value)} {...props}>
      {(names.includes(value) ? names : [value, ...names]).map((name) => <option key={name}>{name}</option>)}
    </select>
  );
}

interface ColorPickerProps {
  value: Color | null;
  onChange: (color: Color | null) => void;
  /** Verilirse "kategorinin rengi" seçeneği çıkar ve bu rengi gösterir. */
  inherited?: Color;
}

export function ColorPicker({ value, onChange, inherited }: ColorPickerProps) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium text-muted">Renk</legend>
      <div className="flex flex-wrap items-center gap-2 max-desk:gap-3">
        {inherited && (
          <label
            data-color={inherited}
            className="flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full border border-line-strong px-2.5 text-sm font-medium transition-colors duration-150 hover:border-accent has-checked:border-accent has-checked:bg-accent-soft has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
          >
            <input type="radio" name="color" className="sr-only" checked={value === null} onChange={() => onChange(null)} />
            <span className="size-3 rounded-full bg-subject" aria-hidden />
            Kategorinin rengi
          </label>
        )}
        {COLORS.map((color) => (
          <label
            key={color}
            data-color={color}
            title={COLOR_NAMES[color]}
            className="grid size-7 cursor-pointer place-items-center rounded-full bg-subject text-bg transition-transform duration-150 hover:scale-110 has-checked:ring-2 has-checked:ring-subject has-checked:ring-offset-2 ring-offset-popup has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-accent max-desk:size-9"
          >
            <input
              type="radio"
              name="color"
              className="sr-only"
              aria-label={COLOR_NAMES[color]}
              checked={value === color}
              onChange={() => onChange(color)}
            />
            {value === color && <Check size={15} strokeWidth={3.5} aria-hidden />}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
