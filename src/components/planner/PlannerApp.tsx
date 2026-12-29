"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { usePlannerActions } from "@/data/mutations";
import { usePlanner } from "@/data/queries";
import type { DayItem, RoutineMark } from "@/data/types";
import { useClock } from "@/data/useClock";
import { useDayLogDrafts } from "@/data/useDayLogDrafts";
import { monthGrid, monthStart, relativeDay, weekDays, weekStart, type Day } from "@/lib/dates";
import type { TaskDraft } from "@/lib/parse-task";
import { itemsForDay, leftovers } from "@/lib/planner";
import { createClient } from "@/lib/supabase/client";
import { DayLog } from "./DayLog";
import { DayView } from "./DayView";
import { GoalsBox } from "./GoalsBox";
import { Leftovers } from "./Leftovers";
import { MonthView } from "./MonthView";
import { PastePreview } from "./PastePreview";
import { PlannerContext, type PlannerContextValue } from "./PlannerContext";
import { QuickAdd } from "./QuickAdd";
import { RoutinesDialog } from "./RoutinesDialog";
import { RoutineDayDialog, TaskDialog, type TaskEdit } from "./TaskDialog";
import { PeriodHeader, TopBar } from "./TopBar";
import { useLocation, type View } from "./useLocation";
import { WeekView } from "./WeekView";

type OpenDialog =
  | { kind: "item"; item: DayItem }
  | { kind: "routines"; id?: string }
  | { kind: "paste"; text: string };

function isCurrentPeriod(view: View, day: Day, today: Day): boolean {
  if (view === "hafta") return weekStart(day) === weekStart(today);
  if (view === "ay") return monthStart(day) === monthStart(today);
  return day === today;
}

function Skeleton() {
  return (
    <div role="status" aria-label="Yükleniyor" className="animate-pulse p-8">
      <div className="mb-8 h-8 w-56 rounded-lg bg-line" />
      {[0, 1, 2, 3].map((i) => <div key={i} className="mb-3 h-12 rounded-lg bg-raised" />)}
    </div>
  );
}

function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="p-8">
      <h1 className="mb-1 font-display text-2xl font-bold">Görevler yüklenemedi</h1>
      <p className="mb-4 text-muted">İnternetini kontrol edip tekrar dene.</p>
      <Button onClick={onRetry}>Tekrar dene</Button>
    </div>
  );
}

export function PlannerApp({ initialStamp }: { initialStamp: number }) {
  const router = useRouter();
  const toast = useToast();
  const { today, minute } = useClock(initialStamp);
  const { view, day, go } = useLocation(today);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);

  // Hep ayın tamamı yüklenir; ay içinde gezinirken beklenmez.
  const month = monthStart(day);
  const range = useMemo(() => {
    const grid = monthGrid(month);
    return { from: grid[0], to: grid[grid.length - 1] };
  }, [month]);
  const { data, isLoading, isError, retry } = usePlanner(range, today);
  const actions = usePlannerActions(today);
  const logs = useDayLogDrafts(actions.saveLog);

  const itemsOn = (target: Day) => itemsForDay(target, data.tasks, data.routines, data.marks);
  const markFor = (item: DayItem): RoutineMark =>
    data.marks.find((mark) => mark.routineId === item.id && mark.day === item.day) ?? {
      routineId: item.id, day: item.day, done: false, skipped: false, hasTimeOverride: false, startMinute: null,
    };

  function saveRoutineTime(item: DayItem, startMinute: number | null) {
    void actions.saveMark({ ...markFor(item), hasTimeOverride: true, startMinute });
  }

  /** Görevi değiştirir; başka güne taşındıysa geri alma sunar. */
  async function updateTask(item: DayItem, edit: Partial<TaskEdit>) {
    const original = data.tasks.find((task) => task.id === item.id);
    const isSaved = await actions.updateTask(item.id, edit);
    if (!isSaved || !original || edit.day === undefined || edit.day === original.day) return;
    toast(`Taşındı: ${relativeDay(edit.day, today)}`, () => {
      const { title, day: oldDay, startMinute, durationMinutes, subject, isImportant } = original;
      void actions.updateTask(item.id, { title, day: oldDay, startMinute, durationMinutes, subject, isImportant });
    });
  }

  async function toggleItem(item: DayItem) {
    if (item.kind === "routine") {
      void actions.saveMark({ ...markFor(item), done: !item.done });
      return;
    }
    const isSaved = await actions.updateTask(item.id, { doneAt: item.done ? null : new Date().toISOString() });
    // Kalanlar'dan bitirilen görev ekrandan kaybolur; yanlış basıldıysa dönebilsin.
    if (isSaved && !item.done && item.day < today) {
      toast("Tamamlandı", () => void actions.updateTask(item.id, { doneAt: null }));
    }
  }

  async function deleteTask(item: DayItem) {
    const original = data.tasks.find((task) => task.id === item.id);
    setDialog(null);
    const isDeleted = await actions.deleteTasks([item.id]);
    if (isDeleted && original) toast("Görev silindi", () => void actions.restoreTask(original));
  }

  async function skipRoutine(item: DayItem) {
    const mark = markFor(item);
    setDialog(null);
    const isSaved = await actions.saveMark({ ...mark, skipped: true });
    if (isSaved) toast("Bu gün atlandı", () => void actions.saveMark(mark));
  }

  async function addPasted(drafts: TaskDraft[]): Promise<boolean> {
    const tasks = await actions.addTasks(drafts);
    if (!tasks) return false;
    setDialog(null);
    toast(`${tasks.length} görev eklendi`, () => void actions.deleteTasks(tasks.map((task) => task.id)));
    return true;
  }

  async function signOut() {
    await createClient().auth.signOut({ scope: "local" });
    router.replace("/giris");
    router.refresh();
  }

  const context: PlannerContextValue = {
    today,
    minute,
    toggleItem: (item) => void toggleItem(item),
    openItem: (item) => setDialog({ kind: "item", item }),
    placeItem: (item, target, startMinute) => {
      if (item.kind === "routine") saveRoutineTime(item, startMinute);
      else void updateTask(item, { day: target, startMinute });
    },
  };

  const header = (
    <PeriodHeader
      view={view}
      day={day}
      isCurrent={isCurrentPeriod(view, day, today)}
      onDay={(next) => go({ day: next })}
      onToday={() => go({ day: today })}
    />
  );
  const openDay = (next: Day) => go({ view: "gun", day: next });
  const withItems = (days: Day[]) => days.map((d) => ({ day: d, items: itemsOn(d) }));

  function renderMain() {
    if (isError && isLoading) return <LoadError onRetry={retry} />;
    if (isLoading) return <Skeleton />;
    if (view === "hafta") return <WeekView days={withItems(weekDays(day))} header={header} onOpenDay={openDay} />;
    if (view === "ay") return <MonthView days={withItems(monthGrid(day))} current={day} header={header} onOpenDay={openDay} />;
    return (
      <DayView
        day={day}
        items={itemsOn(day)}
        header={header}
        log={
          <DayLog
            key={day}
            day={day}
            saved={data.logs.find((log) => log.day === day)}
            draft={logs.drafts[day]}
            onChange={logs.change}
            onFlush={() => logs.flush(day)}
          />
        }
      />
    );
  }

  const taskDay = view === "gun" ? day : today;
  return (
    <PlannerContext value={context}>
      <div className="grid h-dvh grid-rows-[auto_1fr] max-desk:block max-desk:h-auto">
        <TopBar
          view={view}
          onView={(next) => go({ view: next })}
          onRoutines={() => setDialog({ kind: "routines" })}
          onSignOut={() => void signOut()}
          quickAdd={<QuickAdd day={taskDay} actions={actions} onPasteList={(text) => setDialog({ kind: "paste", text })} />}
        />
        <div className="grid min-h-0 grid-cols-[290px_minmax(0,1fr)] max-desk:flex max-desk:flex-col">
          <aside className="overflow-y-auto border-r border-line bg-raised px-[18px] py-6 max-desk:contents">
            <div className="max-desk:order-1 max-desk:bg-raised max-desk:px-4 max-desk:py-5">
              <Leftovers tasks={leftovers(data.tasks, today)} />
            </div>
            <div className="max-desk:order-3 max-desk:border-t max-desk:border-line max-desk:px-4 max-desk:pb-24">
              <GoalsBox goals={data.goals} day={day} actions={actions} />
            </div>
          </aside>
          <main className="grid min-h-0 min-w-0 max-desk:order-2 max-desk:block">{renderMain()}</main>
        </div>
      </div>

      {dialog?.kind === "item" && dialog.item.kind === "task" && (
        <TaskDialog
          key={dialog.item.id}
          item={dialog.item}
          onClose={() => setDialog(null)}
          onDelete={() => void deleteTask(dialog.item)}
          onSave={(edit) => {
            setDialog(null);
            void updateTask(dialog.item, edit);
          }}
        />
      )}
      {dialog?.kind === "item" && dialog.item.kind === "routine" && (
        <RoutineDayDialog
          key={dialog.item.id}
          item={dialog.item}
          onClose={() => setDialog(null)}
          onSkip={() => void skipRoutine(dialog.item)}
          onEditRoutine={() => setDialog({ kind: "routines", id: dialog.item.id })}
          onSaveTime={(startMinute) => {
            setDialog(null);
            saveRoutineTime(dialog.item, startMinute);
          }}
        />
      )}
      {dialog?.kind === "routines" && (
        <RoutinesDialog routines={data.routines} actions={actions} initialId={dialog.id} onClose={() => setDialog(null)} />
      )}
      {dialog?.kind === "paste" && (
        <PastePreview text={dialog.text} initialDay={taskDay} onAdd={addPasted} onClose={() => setDialog(null)} />
      )}
    </PlannerContext>
  );
}
