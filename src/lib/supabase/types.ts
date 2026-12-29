/** Veritabanı şeması. Kaynak: supabase/migrations. Şema değişince burası da güncellenir. */
interface TaskRow {
  id: string;
  user_id: string;
  title: string;
  day: string;
  start_minute: number | null;
  duration_minutes: number | null;
  subject: string;
  is_important: boolean;
  is_routine: boolean;
  done_at: string | null;
  created_at: string;
}

interface RoutineRow {
  id: string;
  user_id: string;
  title: string;
  subject: string;
  start_minute: number | null;
  duration_minutes: number | null;
  weekdays: number[];
  start_day: string;
  end_day: string | null;
  created_at: string;
}

interface RoutineMarkRow {
  routine_id: string;
  user_id: string;
  day: string;
  done: boolean;
  skipped: boolean;
  has_time_override: boolean;
  start_minute: number | null;
}

interface GoalRow {
  id: string;
  user_id: string;
  period: string;
  period_start: string;
  title: string;
  target: number | null;
  progress: number;
  step: number;
  done_at: string | null;
  created_at: string;
}

interface DayLogRow {
  user_id: string;
  day: string;
  note: string;
  study_minutes: number | null;
  screen_minutes: number | null;
}

/** Interface'ler dizin imzası taşımaz; istemcinin beklediği düz nesne türüne açılır. */
type Flat<T> = { [K in keyof T]: T[K] };

type Table<Row, Required extends keyof Row> = {
  Row: Flat<Row>;
  ComputedFields: never;
  Insert: Flat<Pick<Row, Required> & Partial<Omit<Row, Required>>>;
  Update: Flat<Partial<Row>>;
  Relationships: [];
};

export type Database = {
  __InternalSupabase: { PostgrestVersion: "17.2" };
  public: {
    Tables: {
      tasks: Table<TaskRow, "title" | "day">;
      routines: Table<RoutineRow, "title" | "weekdays" | "start_day">;
      routine_marks: Table<RoutineMarkRow, "routine_id" | "day">;
      goals: Table<GoalRow, "period" | "period_start" | "title">;
      day_logs: Table<DayLogRow, "day">;
    };
    Views: { [_ in never]: never };
    Functions: {
      edit_routine: {
        Args: {
          p_id: string;
          p_today: string;
          p_title: string;
          p_subject: string;
          p_start_minute: number | null;
          p_duration_minutes: number | null;
          p_weekdays: number[];
        };
        Returns: string;
      };
      remove_routine: { Args: { p_id: string; p_today: string }; Returns: undefined };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

export type Row<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Row"];
