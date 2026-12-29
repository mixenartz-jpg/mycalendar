-- Kero Takvim: şema ve erişim kuralları.
-- Tek kullanıcılıdır, ama her satır sahibine bağlıdır: veriyi yalnız RLS korur.

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 300),
  day date not null,
  start_minute smallint check (start_minute between 0 and 1439),
  duration_minutes smallint check (duration_minutes between 1 and 1440),
  subject text not null default 'Kişisel'
    check (subject in ('Matematik', 'Geometri', 'Fizik', 'Kimya', 'Biyoloji', 'Türkçe', 'Kişisel')),
  is_important boolean not null default false,
  is_routine boolean not null default false,
  done_at timestamptz,
  created_at timestamptz not null default now()
);
create index tasks_user_day_idx on public.tasks (user_id, day);
-- Kalanlar sorgusu: geçmişteki yapılmamış görevler.
create index tasks_open_idx on public.tasks (user_id, day) where done_at is null and not is_routine;

create table public.routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 300),
  subject text not null default 'Kişisel'
    check (subject in ('Matematik', 'Geometri', 'Fizik', 'Kimya', 'Biyoloji', 'Türkçe', 'Kişisel')),
  start_minute smallint check (start_minute between 0 and 1439),
  duration_minutes smallint check (duration_minutes between 1 and 1440),
  -- 1 = Pazartesi … 7 = Pazar
  weekdays smallint[] not null
    check (cardinality(weekdays) between 1 and 7 and weekdays <@ array[1, 2, 3, 4, 5, 6, 7]::smallint[]),
  start_day date not null,
  end_day date,
  created_at timestamptz not null default now(),
  unique (id, user_id),
  check (end_day is null or end_day >= start_day)
);
create index routines_user_idx on public.routines (user_id);

create table public.routine_marks (
  routine_id uuid not null,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  done boolean not null default false,
  skipped boolean not null default false,
  has_time_override boolean not null default false,
  start_minute smallint check (start_minute between 0 and 1439),
  primary key (routine_id, day),
  -- Başkasının rutinine işaret eklenemesin diye sahip de anahtarın parçası.
  foreign key (routine_id, user_id) references public.routines (id, user_id) on delete cascade
);
create index routine_marks_user_day_idx on public.routine_marks (user_id, day);
create index routine_marks_owner_idx on public.routine_marks (routine_id, user_id);

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  period text not null check (period in ('week', 'month')),
  period_start date not null,
  title text not null check (char_length(title) between 1 and 300),
  target integer check (target between 1 and 1000000),
  progress integer not null default 0 check (progress between 0 and 1000000),
  step integer not null default 10 check (step between 1 and 1000000),
  done_at timestamptz,
  created_at timestamptz not null default now()
);
create index goals_user_period_idx on public.goals (user_id, period_start);

create table public.day_logs (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  note text not null default '' check (char_length(note) <= 5000),
  study_minutes smallint check (study_minutes between 0 and 1440),
  screen_minutes smallint check (screen_minutes between 0 and 1440),
  primary key (user_id, day)
);

-- ————— Erişim: herkes yalnız kendi satırını görür ve değiştirir —————

alter table public.tasks enable row level security;
alter table public.routines enable row level security;
alter table public.routine_marks enable row level security;
alter table public.goals enable row level security;
alter table public.day_logs enable row level security;

revoke all on public.tasks, public.routines, public.routine_marks, public.goals, public.day_logs
  from anon, authenticated;
grant select, insert, update, delete
  on public.tasks, public.routines, public.routine_marks, public.goals, public.day_logs
  to authenticated;

create policy "own tasks" on public.tasks for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own routines" on public.routines for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own routine marks" on public.routine_marks for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own goals" on public.goals for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own day logs" on public.day_logs for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- ————— Rutin değişince geçmiş bozulmasın —————

-- Geçmişi olan rutin dün kapanır, yenisi bugün açılır. Bugün ve sonrasının
-- işaretleri yeni rutine taşınır.
create function public.edit_routine(
  p_id uuid, p_today date, p_title text, p_subject text,
  p_start_minute int, p_duration_minutes int, p_weekdays smallint[]
) returns uuid
language plpgsql security invoker set search_path = ''
as $$
declare
  old_row public.routines;
  new_id uuid;
begin
  select * into old_row from public.routines where id = p_id for update;
  if not found then
    raise exception 'routine not found' using errcode = 'P0002';
  end if;

  if old_row.start_day >= p_today then
    update public.routines
      set title = p_title, subject = p_subject, start_minute = p_start_minute,
          duration_minutes = p_duration_minutes, weekdays = p_weekdays
      where id = p_id;
    return p_id;
  end if;

  insert into public.routines (title, subject, start_minute, duration_minutes, weekdays, start_day, end_day)
    values (p_title, p_subject, p_start_minute, p_duration_minutes, p_weekdays, p_today, old_row.end_day)
    returning id into new_id;
  update public.routine_marks set routine_id = new_id where routine_id = p_id and day >= p_today;
  update public.routines set end_day = p_today - 1 where id = p_id;
  return new_id;
end;
$$;

-- Rutini kaldırır; geçmiş günlerde görünmeye devam eder.
create function public.remove_routine(p_id uuid, p_today date) returns void
language plpgsql security invoker set search_path = ''
as $$
declare
  first_day date;
  last_day date;
begin
  select start_day into first_day from public.routines where id = p_id for update;
  if not found then
    raise exception 'routine not found' using errcode = 'P0002';
  end if;

  last_day := case
    when exists (select 1 from public.routine_marks where routine_id = p_id and day = p_today and done)
      then p_today
    else p_today - 1
  end;

  if last_day < first_day then
    delete from public.routines where id = p_id;
  else
    update public.routines set end_day = last_day where id = p_id;
  end if;
end;
$$;

revoke execute on function public.edit_routine(uuid, date, text, text, int, int, smallint[]) from public, anon;
revoke execute on function public.remove_routine(uuid, date) from public, anon;
grant execute on function public.edit_routine(uuid, date, text, text, int, int, smallint[]) to authenticated;
grant execute on function public.remove_routine(uuid, date) to authenticated;
