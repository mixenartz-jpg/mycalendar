-- Erişim kurallarının testi. Tek işlemde çalışır, iz bırakmaz (rollback).
-- Bir kural bozuksa "TEST: ..." hatasıyla durur.
begin;

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@example.test'),
  ('00000000-0000-4000-8000-00000000000b', 'b@example.test');

-- A kullanıcısı
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}';

insert into public.tasks (title, day) values ('A görevi', '2026-12-29');
insert into public.goals (period, period_start, title) values ('week', '2026-12-28', 'A hedefi');
insert into public.day_logs (day, note) values ('2026-12-29', 'A notu');
insert into public.routines (id, title, weekdays, start_day) values
  ('00000000-0000-4000-8000-0000000000a1', 'Eski ad', '{1,2,3,4,5,6,7}', '2026-12-20'),
  ('00000000-0000-4000-8000-0000000000a2', 'Bugün başlayan', '{2}', '2026-12-29');
insert into public.routine_marks (routine_id, day, done) values
  ('00000000-0000-4000-8000-0000000000a1', '2026-12-28', true),
  ('00000000-0000-4000-8000-0000000000a1', '2026-12-29', true);

do $$
declare new_id uuid;
begin
  new_id := public.edit_routine('00000000-0000-4000-8000-0000000000a1', '2026-12-29', 'Yeni ad', 'Türkçe', null, 30, '{2,4}');
  if new_id = '00000000-0000-4000-8000-0000000000a1' then raise exception 'TEST: geçmişi olan rutin yerinde değişti'; end if;
  if (select title || end_day from public.routines where id = '00000000-0000-4000-8000-0000000000a1') is distinct from 'Eski ad2026-12-28'
    then raise exception 'TEST: eski rutin korunmadı'; end if;
  if (select count(*) from public.routine_marks where routine_id = '00000000-0000-4000-8000-0000000000a1' and day = '2026-12-28') <> 1
    then raise exception 'TEST: dünün işareti kayboldu'; end if;
  if (select count(*) from public.routine_marks where routine_id = new_id and day = '2026-12-29' and done) <> 1
    then raise exception 'TEST: bugünün işareti taşınmadı'; end if;

  perform public.remove_routine(new_id, '2026-12-29');
  if (select end_day from public.routines where id = new_id) is distinct from date '2026-12-29'
    then raise exception 'TEST: bugün yapılmış rutin bugünden silindi'; end if;

  perform public.remove_routine('00000000-0000-4000-8000-0000000000a2', '2026-12-29');
  if exists (select 1 from public.routines where id = '00000000-0000-4000-8000-0000000000a2')
    then raise exception 'TEST: geçmişi olmayan rutin silinmedi'; end if;
end $$;

-- Kategoriler, Bir ara ve önemli günler
insert into public.special_days (title, day, is_yearly) values ('A doğum günü', '2027-01-04', true);
do $$
declare touched int;
begin
  if (select count(*) from public.categories) <> 12 then raise exception 'TEST: hazır kategoriler gelmedi'; end if;
  insert into public.categories (name, color) values ('Gitar', 'red');
  insert into public.tasks (title, day, subject, checklist) values ('Akor çalış', null, 'Gitar', '[{"text":"Am","done":false}]');
  update public.categories set name = 'Müzik' where name = 'Gitar';
  if not exists (select 1 from public.tasks where title = 'Akor çalış' and subject = 'Müzik')
    then raise exception 'TEST: kategori adı göreve yansımadı'; end if;
  delete from public.categories where name = 'Müzik';
  if not exists (select 1 from public.tasks where title = 'Akor çalış' and subject = 'Kişisel')
    then raise exception 'TEST: silinen kategorinin görevi Kişisel olmadı'; end if;
  delete from public.categories where name = 'Kişisel';
  get diagnostics touched = row_count;
  if touched <> 0 then raise exception 'TEST: Kişisel silindi'; end if;
  begin
    update public.categories set name = 'x' where name = 'Kişisel';
    raise exception using errcode = 'P0003', message = 'TEST: Kişisel adı değişti';
  exception when raise_exception then null;
  end;
  begin
    insert into public.tasks (title, day, start_minute) values ('x', null, 600);
    raise exception 'TEST: Bir ara görevi saat aldı';
  exception when check_violation then null;
  end;
end $$;

-- B kullanıcısı
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000000b","role":"authenticated"}';

do $$
declare touched int;
begin
  if exists (select 1 from public.tasks) or exists (select 1 from public.routines)
    or exists (select 1 from public.routine_marks) or exists (select 1 from public.goals)
    or exists (select 1 from public.day_logs) or exists (select 1 from public.special_days)
    or exists (select 1 from public.categories where user_id <> auth.uid())
    then raise exception 'TEST: B, A''nın verisini görüyor'; end if;

  update public.tasks set title = 'B değiştirdi';
  get diagnostics touched = row_count;
  if touched <> 0 then raise exception 'TEST: B, A''nın görevini değiştirdi'; end if;

  begin
    insert into public.tasks (title, day, user_id) values ('x', '2026-12-29', '00000000-0000-4000-8000-00000000000a');
    raise exception 'TEST: B, A adına görev ekledi';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into public.routine_marks (routine_id, day) values ('00000000-0000-4000-8000-0000000000a1', '2026-12-30');
    raise exception 'TEST: B, A''nın rutinine işaret ekledi';
  exception when foreign_key_violation then null;
  end;

  begin
    perform public.edit_routine('00000000-0000-4000-8000-0000000000a1', '2026-12-29', 'x', 'Fizik', null, null, '{1}');
    raise exception 'TEST: B, A''nın rutinini düzenledi';
  exception when no_data_found then null;
  end;
end $$;

-- Girişsiz istek
set local role anon;
do $$
declare t text;
begin
  foreach t in array array['tasks', 'routines', 'routine_marks', 'goals', 'day_logs', 'categories', 'special_days'] loop
    begin
      execute format('select 1 from public.%I limit 1', t);
      raise exception 'TEST: girişsiz istek % tablosunu okudu', t;
    exception when insufficient_privilege then null;
    end;
  end loop;
end $$;

-- Hesap silinince verisi de sorunsuz silinir.
reset role;
delete from auth.users where id = '00000000-0000-4000-8000-00000000000a';

rollback;
select 'tamam' as sonuc;
