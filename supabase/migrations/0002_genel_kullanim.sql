-- Genel kullanım: kategoriler, renkler, Bir ara, not, maddeler, önemli günler.
-- Önceki sürümle uyumludur: var olan alanların adı ve anlamı değişmez.

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40 and name = btrim(name)),
  color text not null default 'gray' check (color in
    ('gray', 'red', 'orange', 'yellow', 'lime', 'green', 'teal', 'sky', 'blue', 'indigo', 'purple', 'pink')),
  position smallint not null default 100,
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

alter table public.categories enable row level security;
revoke all on public.categories from anon, authenticated;
grant select, insert, update, delete on public.categories to authenticated;
create policy "read own categories" on public.categories for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "add own categories" on public.categories for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "change own categories" on public.categories for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
-- Kişisel silinemez: silinen kategorilerin görevleri oraya geçer.
create policy "delete own categories" on public.categories for delete to authenticated
  using ((select auth.uid()) = user_id and name <> 'Kişisel');

create function public.keep_default_category() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if old.name = 'Kişisel' and new.name <> old.name then
    raise exception 'default category cannot be renamed' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke execute on function public.keep_default_category() from public, anon, authenticated;
create trigger keep_default_category before update on public.categories
  for each row execute function public.keep_default_category();

-- Her kullanıcı hazır kategorilerle başlar.
create schema if not exists private;
revoke all on schema private from public;

create function private.seed_categories() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.categories (user_id, name, color, position) values
    (new.id, 'Kişisel', 'gray', 1), (new.id, 'Spor', 'lime', 2), (new.id, 'Ev', 'yellow', 3),
    (new.id, 'Alışveriş', 'sky', 4), (new.id, 'Sosyal', 'blue', 5), (new.id, 'İzle', 'indigo', 6),
    (new.id, 'Matematik', 'pink', 7), (new.id, 'Geometri', 'purple', 8), (new.id, 'Fizik', 'teal', 9),
    (new.id, 'Kimya', 'green', 10), (new.id, 'Biyoloji', 'red', 11), (new.id, 'Türkçe', 'orange', 12);
  return new;
end;
$$;
revoke execute on function private.seed_categories() from public, anon, authenticated;
create trigger seed_categories after insert on auth.users
  for each row execute function private.seed_categories();

insert into public.categories (user_id, name, color, position)
select u.id, c.name, c.color, c.position
from auth.users u
cross join (values
  ('Kişisel', 'gray', 1), ('Spor', 'lime', 2), ('Ev', 'yellow', 3), ('Alışveriş', 'sky', 4),
  ('Sosyal', 'blue', 5), ('İzle', 'indigo', 6), ('Matematik', 'pink', 7), ('Geometri', 'purple', 8),
  ('Fizik', 'teal', 9), ('Kimya', 'green', 10), ('Biyoloji', 'red', 11), ('Türkçe', 'orange', 12)
) as c (name, color, position);

-- subject artık kullanıcının kategorisidir: ad değişince görevler de değişir,
-- kategori silinince görevler Kişisel'e geçer.
alter table public.tasks
  drop constraint tasks_subject_check,
  add constraint tasks_category_fkey foreign key (user_id, subject)
    references public.categories (user_id, name) on update cascade on delete set default (subject);
create index tasks_category_idx on public.tasks (user_id, subject);

alter table public.routines
  drop constraint routines_subject_check,
  add constraint routines_category_fkey foreign key (user_id, subject)
    references public.categories (user_id, name) on update cascade on delete set default (subject),
  add column color text check (color in
    ('gray', 'red', 'orange', 'yellow', 'lime', 'green', 'teal', 'sky', 'blue', 'indigo', 'purple', 'pink'));
create index routines_category_idx on public.routines (user_id, subject);

-- day boşsa görev Bir ara'dadır. color boşsa kategorinin rengi kullanılır.
alter table public.tasks
  alter column day drop not null,
  add column color text check (color in
    ('gray', 'red', 'orange', 'yellow', 'lime', 'green', 'teal', 'sky', 'blue', 'indigo', 'purple', 'pink')),
  add column note text not null default '' check (char_length(note) <= 5000),
  -- [{ "text": "Süt", "done": false }]
  add column checklist jsonb not null default '[]'
    check (jsonb_typeof(checklist) = 'array' and jsonb_array_length(checklist) <= 100
           and octet_length(checklist::text) <= 60000),
  add constraint tasks_someday_has_no_time check (day is not null or start_minute is null);
create index tasks_someday_idx on public.tasks (user_id, created_at) where day is null;

-- Rutinin yalnız o günkü süresi. Boşsa rutinin kendi süresi geçerlidir.
alter table public.routine_marks
  add column duration_minutes smallint check (duration_minutes between 1 and 1440);

create table public.special_days (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 100),
  day date not null,
  is_yearly boolean not null default false,
  created_at timestamptz not null default now()
);
create index special_days_user_idx on public.special_days (user_id, day);
alter table public.special_days enable row level security;
revoke all on public.special_days from anon, authenticated;
grant select, insert, update, delete on public.special_days to authenticated;
create policy "own special days" on public.special_days for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- p_color varsayılanlıdır: önceki sürümün çağrısı da çalışır.
drop function public.edit_routine(uuid, date, text, text, int, int, smallint[]);
create function public.edit_routine(
  p_id uuid, p_today date, p_title text, p_subject text,
  p_start_minute int, p_duration_minutes int, p_weekdays smallint[], p_color text default null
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
          duration_minutes = p_duration_minutes, weekdays = p_weekdays, color = p_color
      where id = p_id;
    return p_id;
  end if;

  insert into public.routines (title, subject, start_minute, duration_minutes, weekdays, color, start_day, end_day)
    values (p_title, p_subject, p_start_minute, p_duration_minutes, p_weekdays, p_color, p_today, old_row.end_day)
    returning id into new_id;
  update public.routine_marks set routine_id = new_id where routine_id = p_id and day >= p_today;
  update public.routines set end_day = p_today - 1 where id = p_id;
  return new_id;
end;
$$;
revoke execute on function public.edit_routine(uuid, date, text, text, int, int, smallint[], text) from public, anon;
grant execute on function public.edit_routine(uuid, date, text, text, int, int, smallint[], text) to authenticated;
