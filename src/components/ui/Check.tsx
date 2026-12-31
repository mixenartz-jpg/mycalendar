import { Check as CheckIcon } from "lucide-react";

interface CheckProps {
  checked: boolean;
  label: string;
  onToggle: () => void;
}

export function Check({ checked, label, onToggle }: CheckProps) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={`${label}, yapıldı`}
      onClick={onToggle}
      className={`relative grid size-6 shrink-0 place-items-center rounded-full border-2 transition-colors duration-150 after:absolute after:-inset-2 ${
        checked ? "border-accent bg-accent text-on-accent" : "border-line-strong bg-bg text-transparent hover:border-accent"
      }`}
    >
      <CheckIcon
        size={14}
        strokeWidth={4}
        aria-hidden
        className={`transition-transform duration-200 ease-out-expo ${checked ? "scale-100" : "scale-50"}`}
      />
    </button>
  );
}
