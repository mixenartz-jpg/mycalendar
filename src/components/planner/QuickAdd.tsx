"use client";

import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import type { PlannerActions } from "@/data/mutations";
import { formatMinute, relativeDay, type Day } from "@/lib/dates";
import { parseTask, type TaskDraft } from "@/lib/parse-task";
import { usePlannerContext } from "./PlannerContext";

const TYPING = "input, textarea, select, dialog, [contenteditable]";

function addedText(draft: TaskDraft, today: Day): string {
  const time = draft.startMinute === null ? "" : `, ${formatMinute(draft.startMinute)}`;
  return `Eklendi: ${relativeDay(draft.day, today)}${time}`;
}

interface QuickAddProps {
  /** Yeni görevin ekleneceği gün. */
  day: Day;
  actions: PlannerActions;
  onPasteList: (text: string) => void;
}

export function QuickAdd({ day, actions, onPasteList }: QuickAddProps) {
  const { today, categories } = usePlannerContext();
  const toast = useToast();
  const [text, setText] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function focusOnN(event: KeyboardEvent) {
      const isTyping = event.target instanceof Element && event.target.closest(TYPING);
      if (event.key.toLowerCase() !== "n" || event.ctrlKey || event.metaKey || event.altKey || isTyping) return;
      event.preventDefault();
      inputRef.current?.focus();
    }
    document.addEventListener("keydown", focusOnN);
    return () => document.removeEventListener("keydown", focusOnN);
  }, []);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const draft = parseTask(text, day, today, categories.map((category) => category.name));
    if (!draft) return;
    setText("");
    const tasks = await actions.addTasks([draft]);
    if (tasks) {
      toast(addedText(draft, today), () => void actions.deleteTasks(tasks.map((task) => task.id)));
    } else {
      // Kaydolmadıysa yazı kaybolmasın; bu arada yenisi yazıldıysa ona dokunma.
      setText((current) => current || text);
    }
  }

  function handlePaste(event: ClipboardEvent) {
    const pasted = event.clipboardData.getData("text");
    if (!/[\r\n]/.test(pasted.trim())) return;
    event.preventDefault();
    onPasteList(pasted);
  }

  return (
    <form onSubmit={handleSubmit} className="relative max-w-[760px] flex-1 max-desk:order-first max-desk:basis-full">
      <Plus size={19} strokeWidth={2.5} aria-hidden className="pointer-events-none absolute top-3 left-3.5 text-accent" />
      <input
        ref={inputRef}
        aria-label="Görev ekle"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onPaste={handlePaste}
        autoComplete="off"
        placeholder="Görev yaz ya da liste yapıştır"
        className="h-11 w-full rounded-xl border-[1.5px] border-line-strong bg-bg pr-4 pl-[42px] transition-colors duration-150 placeholder:text-faint placeholder:opacity-100 hover:border-accent focus:border-accent focus:outline-3 focus:outline-offset-0 focus:outline-accent-soft max-desk:text-base"
      />
    </form>
  );
}
