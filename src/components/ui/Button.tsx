import type { ButtonHTMLAttributes } from "react";

const VARIANTS = {
  primary: "bg-accent text-on-accent hover:bg-accent-strong",
  plain: "text-muted hover:bg-hover hover:text-ink",
  danger: "text-danger hover:bg-danger-soft",
} as const;

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof VARIANTS;
}

export function Button({ variant = "primary", type = "button", className = "", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={`min-h-9 rounded-[10px] px-3 text-sm whitespace-nowrap font-semibold transition-colors duration-150 disabled:opacity-60 max-desk:min-h-11 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}

export function IconButton({ className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { "aria-label": string }) {
  return (
    <button
      type="button"
      title={props["aria-label"]}
      className={`grid size-9 place-items-center rounded-[10px] text-muted transition-colors duration-150 hover:bg-hover hover:text-ink max-desk:size-11 ${className}`}
      {...props}
    />
  );
}
