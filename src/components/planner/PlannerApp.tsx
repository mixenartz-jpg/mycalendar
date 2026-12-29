"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { usePlannerActions } from "@/data/mutations";
import { usePlanner } from "@/data/queries";
import type { DayItem, RoutineMark, Task } from "@/data/types";
import { useClock } from "@/data/useClock";
import { useDayLogDrafts } from "@/data/useDayLogDrafts";
import { monthGrid, monthStart, relativeDay, weekDays, weekStart, type Day } from "@/lib/dates";
import { parseList, type TaskDraft } from "@/lib/parse-task";
import { itemsForDay, leftovers, someday } from "@/lib/planner";
import type { TimeSpan } from "@/lib/timeline";
import { createClient } from "@/lib/supabase/client";
import { CategoriesDialog } from "./CategoriesDialog";
import { DayLog } from "./DayLog";
import { DayView } from "./DayView";
import { GoalsBox } from "./GoalsBox";
import { MonthView } from "./MonthView";
import { PastePreview } from "./PastePreview";
import { PlannerContext, type PlannerContextValue } from "./PlannerContext";
import { QuickAdd } from "./QuickAdd";
import { RoutinesDialog } from "./RoutinesDialog";
import { SpecialDaysDialog, SpecialDaysStrip } from "./SpecialDays";
import { editOf, newEdit, RoutineDayDialog, TaskDialog, type TaskEdit } from "./TaskDialog";
import { PeriodHeader, TopBar } from "./TopBar";
import { useLocation, type View } from "./useLocation";
import { WaitingTasks } from "./WaitingTasks";
import { WeekView } from "./WeekView";

type OpenDialog =
  | { kind: "item"; item: DayItem }
  | { kind: "new"; day: Day; span: TimeSpan }
  | { kind: "routines"; id?: string }
  | { kind: "categories" }
  | { kind: "specialDays" }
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
  // Rutinin ekrandaki satırı her zaman bir güne aittir; `today` yalnız tür içindir.
  const markFor = (item: DayItem): RoutineMark =>
    data.marks.find((mark) => mark.routineId === item.id && mark.day === item.day) ?? {
      routineId: item.id, day: item.day ?? today, done: false, skipped: false,
      hasTimeOverride: false, startMinute: null, durationMinutes: null,
    };

  const saveRoutineTime = (item: DayItem, startMinute: number | null, durationMinutes: number | null) =>
    actions.saveMark({ ...markFor(item), hasTimeOverride: true, startMinute, durationMinutes });

  /** Görevi değiştirir; başka güne taşındıysa geri alma sunar. */
  async function updateTask(item: DayItem, edit: Partial<TaskEdit>) {
    const original = data.tasks.find((task) => task.id === item.id);
    const isSaved = await actions.updateTask(item.id, edit);
    if (!isSaved || !original || edit.day === undefined || edit.day === original.day) return;
    toast(edit.day === null ? "Bir ara'ya alındı" : `Taşındı: ${relativeDay(edit.day, today)}`, () => {
      // Yalnız taşıma geri alınır; aynı anda yazılan not ve maddeler kalır.
      void actions.updateTask(item.id, { day: original.day, startMinute: original.startMinute });
    });
  }

  async function toggleItem(item: DayItem) {
    if (item.kind === "routine") {
      void actions.saveMark({ ...markFor(item), done: !item.done });
      return;
    }
    const patch: Partial<Task> = { doneAt: item.done ? null : new Date().toISOString() };
    // Bir ara'dan bitirilen iş bugünün yapılanlarına yazılır.
    if (item.day === null) patch.day = today;
    const isSaved = await actions.updateTask(item.id, patch);
    // Bekleyenlerden bitirilen görev listeden kaybolur; yanlış basıldıysa dönebilsin.
    if (isSaved && !item.done && (item.day === null || item.day < today)) {
      toast("Tamamlandı", () => void actions.updateTask(item.id, { doneAt: null, day: item.day }));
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

  /** Saati ya da "yarın"ı yazılan iş o güne, diğerleri Bir ara'ya düşer. */
  async function addSomeday(text: string): Promise<boolean> {
    const names = data.categories.map((category) => category.name);
    const drafts = parseList(text, today, today, names)
      .map((draft) => (draft.startMinute === null && draft.day === today ? { ...draft, day: null } : draft));
    const tasks = await actions.addTasks(drafts);
    if (!tasks) return false;
    const scheduled = tasks.find((task) => task.day !== null);
    const added = scheduled?.day ? `Eklendi: ${relativeDay(scheduled.day, today)}` : "Eklendi: Bir ara";
    toast(tasks.length > 1 ? `${tasks.length} görev eklendi` : added, () =>
      void actions.deleteTasks(tasks.map((task) => task.id)));
    return true;
  }

  async function addFromDialog(edit: TaskEdit) {
    setDialog(null);
    const tasks = await actions.addTasks([{ ...edit, isRoutine: false }]);
    if (tasks) toast("Görev eklendi", () => void actions.deleteTasks(tasks.map((task) => task.id)));
  }

  async function signOut() {
    await createClient().auth.signOut({ scope: "local" });
    router.replace("/giris");
    router.refresh();
  }

  const context: PlannerContextValue = {
    today,
    minute,
    categories: data.categories,
    specialDays: data.specialDays,
    colorOf: ({ color, subject }) =>
      color ?? data.categories.find((category) => category.name === subject)?.color ?? "gray",
    toggleItem: (item) => void toggleItem(item),
    openItem: (item) => setDialog({ kind: "item", item }),
    openNew: (target, span) => setDialog({ kind: "new", day: target, span }),
    resizeItem: (item, span) =>
      item.kind === "routine"
        ? saveRoutineTime(item, span.startMinute, span.durationMinutes)
        : actions.updateTask(item.id, span),
    placeItem: (item, target, startMinute) => {
      if (item.kind === "routine") void saveRoutineTime(item, startMinute, markFor(item).durationMinutes);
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
        header={<>{header}<SpecialDaysStrip day={day} onOpen={() => setDialog({ kind: "specialDays" })} /></>}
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
          onCategories={() => setDialog({ kind: "categories" })}
          onRoutines={() => setDialog({ kind: "routines" })}
          onSignOut={() => void signOut()}
          quickAdd={<QuickAdd day={taskDay} actions={actions} onPasteList={(text) => setDialog({ kind: "paste", text })} />}
        />
        <div className="grid min-h-0 grid-cols-[290px_minmax(0,1fr)] max-desk:flex max-desk:flex-col">
          <aside className="overflow-y-auto border-r border-line bg-raised px-[18px] py-6 max-desk:contents">
            <div className="max-desk:order-1 max-desk:bg-raised max-desk:px-4 max-desk:py-5">
              <WaitingTasks
                leftovers={leftovers(data.tasks, today)}
                someday={someday(data.tasks)}
                onAddSomeday={addSomeday}
              />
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
          initial={editOf(dialog.item, today)}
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
          day={dialog.item.day ?? today}
          onClose={() => setDialog(null)}
          onSkip={() => void skipRoutine(dialog.item)}
          onEditRoutine={() => setDialog({ kind: "routines", id: dialog.item.id })}
          onSaveTime={(startMinute, durationMinutes) => {
            setDialog(null);
            // Süreye dokunulmadıysa rutinin kendi süresini izlemeye devam eder.
            const isSameDuration = durationMinutes === dialog.item.durationMinutes;
            const duration = isSameDuration ? markFor(dialog.item).durationMinutes : durationMinutes;
            void saveRoutineTime(dialog.item, startMinute, duration);
          }}
        />
      )}
      {dialog?.kind === "new" && (
        <TaskDialog
          initial={newEdit(dialog.day, dialog.span)}
          onClose={() => setDialog(null)}
          onSave={(edit) => void addFromDialog(edit)}
        />
      )}
      {dialog?.kind === "categories" && <CategoriesDialog actions={actions} onClose={() => setDialog(null)} />}
      {dialog?.kind === "specialDays" && <SpecialDaysDialog actions={actions} onClose={() => setDialog(null)} />}
      {dialog?.kind === "routines" && (
        <RoutinesDialog routines={data.routines} actions={actions} initialId={dialog.id} onClose={() => setDialog(null)} />
      )}
      {dialog?.kind === "paste" && (
        <PastePreview text={dialog.text} initialDay={taskDay} onAdd={addPasted} onClose={() => setDialog(null)} />
      )}
    </PlannerContext>
  );
}
