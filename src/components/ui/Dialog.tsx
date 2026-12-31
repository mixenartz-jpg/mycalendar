"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

interface DialogProps {
  title: string;
  description?: string;
  isWide?: boolean;
  onClose: () => void;
  children: ReactNode;
}

/** Tarayıcının kendi penceresi: odağı içeride tutar, Esc ile kapanır. */
export function Dialog({ title, description, isWide = false, onClose, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className={`m-auto max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl bg-popup p-6 text-ink ${
        isWide ? "w-[min(720px,calc(100vw-2rem))]" : "w-[min(480px,calc(100vw-2rem))]"
      }`}
    >
      <h2 id={titleId} className="font-display text-xl font-bold tracking-tight">{title}</h2>
      {description && <p className="mt-1 text-muted">{description}</p>}
      <div className="mt-4">{children}</div>
    </dialog>
  );
}

export function DialogFooter({ children }: { children: ReactNode }) {
  return <div className="mt-6 flex flex-wrap justify-end gap-2">{children}</div>;
}
