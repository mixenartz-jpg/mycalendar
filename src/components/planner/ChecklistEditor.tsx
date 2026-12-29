"use client";

import { useState, type ClipboardEvent, type KeyboardEvent } from "react";
import { Plus, X } from "lucide-react";
import { IconButton } from "@/components/ui/Button";
import { inputClass } from "@/components/ui/Field";
import type { ChecklistItem } from "@/data/types";

const MAX_ITEMS = 100;
const MAX_ITEM_LENGTH = 200;
const PENDING_NAME = "pendingItem";

/** Yazılıp Enter'a basılmadan kaydedilen son madde de listeye girer. */
export function withPendingItem(form: HTMLFormElement, checklist: ChecklistItem[]): ChecklistItem[] {
  const pending = new FormData(form).get(PENDING_NAME);
  const items = typeof pending === "string" ? [...checklist, { text: pending, done: false }] : checklist;
  return items.map((item) => ({ ...item, text: item.text.trim() })).filter((item) => item.text);
}

interface ChecklistEditorProps {
  value: ChecklistItem[];
  onChange: (value: ChecklistItem[]) => void;
}

export function ChecklistEditor({ value, onChange }: ChecklistEditorProps) {
  const [text, setText] = useState("");

  function add(texts: string[]) {
    const items = texts
      .map((entry) => entry.trim().slice(0, MAX_ITEM_LENGTH))
      .filter(Boolean)
      .map((entry) => ({ text: entry, done: false }));
    setText("");
    if (items.length > 0) onChange([...value, ...items].slice(0, MAX_ITEMS));
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key !== "Enter" || !text.trim()) return;
    // Enter pencereyi kaydetmesin, sıradaki maddeye geçsin.
    event.preventDefault();
    add([text]);
  }

  function handlePaste(event: ClipboardEvent) {
    const lines = event.clipboardData.getData("text").split(/\r\n|\r|\n/);
    if (lines.filter((line) => line.trim()).length < 2) return;
    event.preventDefault();
    add([text, ...lines]);
  }

  const changeItem = (index: number, patch: Partial<ChecklistItem>) =>
    onChange(value.map((item, i) => (i === index ? { ...item, ...patch } : item)));

  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium text-muted">Maddeler</legend>
      <ul>
        {value.map((item, i) => (
          <li key={i} className="flex items-center gap-2.5">
            <input
              type="checkbox"
              className="size-5 shrink-0 accent-accent"
              aria-label={`${item.text}, tamam`}
              checked={item.done}
              onChange={(event) => changeItem(i, { done: event.target.checked })}
            />
            <input
              aria-label={`${i + 1}. madde`}
              className={`min-h-9 min-w-0 flex-1 rounded-lg px-1.5 max-desk:min-h-11 max-desk:text-base ${item.done ? "text-muted line-through" : ""}`}
              value={item.text}
              maxLength={MAX_ITEM_LENGTH}
              onChange={(event) => changeItem(i, { text: event.target.value })}
            />
            <IconButton aria-label={`${item.text}, maddeyi sil`} onClick={() => onChange(value.filter((_, j) => j !== i))}>
              <X size={16} aria-hidden />
            </IconButton>
          </li>
        ))}
      </ul>
      {value.length < MAX_ITEMS && (
        <div className="relative mt-1">
          <Plus size={16} aria-hidden className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-faint" />
          <input
            aria-label="Madde ekle"
            name={PENDING_NAME}
            className={`${inputClass} pl-9`}
            placeholder="Madde yaz, Enter'a bas"
            value={text}
            maxLength={MAX_ITEM_LENGTH}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
          />
        </div>
      )}
    </fieldset>
  );
}
