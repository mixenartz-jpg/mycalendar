import type { ReactNode, SelectHTMLAttributes } from "react";
import { formatDuration } from "@/lib/dates";

export const inputClass =
  "min-h-[42px] w-full rounded-[10px] border border-line-strong bg-bg px-3 py-2 text-[0.9375rem] font-normal text-ink transition-colors duration-150 placeholder:text-faint placeholder:opacity-100 hover:border-accent max-desk:text-base";

export function Field({ label, className = "", children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <label className={`grid min-w-0 grid-cols-1 content-start gap-1.5 text-sm font-medium text-muted ${className}`}>
      {label}
      {children}
    </label>
  );
}

const DURATIONS = [15, 30, 45, 60, 90, 120, 150, 180, 240];

export type SelectProps<T> = Omit<SelectHTMLAttributes<HTMLSelectElement>, "value" | "onChange"> & {
  value: T;
  onChange: (value: T) => void;
};

interface DurationSelectProps extends SelectProps<number | null> {
  options?: number[];
  emptyLabel?: string;
}

export function DurationSelect({ value, onChange, options = DURATIONS, emptyLabel = "Yok", ...props }: DurationSelectProps) {
  const all = value === null || options.includes(value) ? options : [...options, value].sort((a, b) => a - b);
  return (
    <select
      className={inputClass}
      value={value ?? ""}
      onChange={(event) => onChange(event.target.value === "" ? null : Number(event.target.value))}
      {...props}
    >
      <option value="">{emptyLabel}</option>
      {all.map((minutes) => (
        <option key={minutes} value={minutes}>{minutes === 0 ? "0" : formatDuration(minutes)}</option>
      ))}
    </select>
  );
}
