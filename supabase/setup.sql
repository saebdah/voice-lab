-- =====================================================================
--  Voice Listening Lab — database setup for Supabase
--  Run this ONCE: Supabase dashboard → SQL Editor → New query →
--  paste the whole file → Run.
--
--  BEFORE RUNNING: change the e-mail on the line marked  >>> CHANGE  <<<
--  to the e-mail you will use for the instructor login.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------- tables ----------------------------------------------------
create table if not exists public.instructors (
  email text primary key
);

-- >>> CHANGE <<<  put your instructor e-mail here (you can add more rows later)
insert into public.instructors(email) values ('CHANGE-ME@just.edu.jo')
on conflict do nothing;

create table if not exists public.sections (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  code        text not null unique,          -- stored lower-case
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists public.students (
  section_id   uuid not null references public.sections(id) on delete cascade,
  student_no   text not null check (student_no ~ '^[0-9]{6}$'),
  name         text,
  pin_hash     text,
  pin_set_at   timestamptz,
  failed       int not null default 0,
  locked_until timestamptz,
  last_seen    timestamptz,
  created_at   timestamptz not null default now(),
  primary key (section_id, student_no)
);

create table if not exists public.sessions (
  token       uuid primary key default gen_random_uuid(),
  section_id  uuid not null,
  student_no  text not null,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null default now() + interval '60 days',
  foreign key (section_id, student_no) references public.students on delete cascade
);

create table if not exists public.trials (
  id          bigint generated always as identity primary key,
  section_id  uuid not null,
  student_no  text not null,
  sample_id   text not null,
  mode        text,
  retest      boolean not null default false,
  cv          jsonb,
  gr          jsonb,
  plays       int,
  secs        int,
  scale       text,
  created_at  timestamptz not null default now(),
  foreign key (section_id, student_no) references public.students on delete cascade
);
create index if not exists trials_by_student on public.trials(section_id, student_no, created_at);

create table if not exists public.assignments (
  id          uuid primary key default gen_random_uuid(),
  section_id  uuid not null references public.sections(id) on delete cascade,
  title       text not null,
  notes       text,
  kind        text not null default 'guided' check (kind in ('guided','any','list')),
  n_required  int  not null default 10 check (n_required between 1 and 296),
  sample_ids  text[] not null default '{}',
  opens_at    timestamptz not null default now(),
  due_at      timestamptz not null,
  created_at  timestamptz not null default now()
);

-- Nobody reaches the tables directly through the API.
-- Everything goes through the functions below.
alter table public.instructors enable row level security;
alter table public.sections    enable row level security;
alter table public.students    enable row level security;
alter table public.sessions    enable row level security;
alter table public.trials      enable row level security;
alter table public.assignments enable row level security;
revoke all on all tables in schema public from anon, authenticated;

-- ---------- helpers ---------------------------------------------------
create or replace function public._session(p_token uuid)
returns public.sessions language plpgsql stable security definer
set search_path = public as $$
declare s public.sessions;
begin
  select * into s from public.sessions where token = p_token and expires_at > now();
  if not found then
    raise exception 'invalid_session' using errcode = '28000';
  end if;
  return s;
end $$;

create or replace function public._assignments_json(p_section uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', a.id, 'title', a.title, 'notes', a.notes, 'kind', a.kind,
           'n_required', a.n_required, 'sample_ids', a.sample_ids,
           'opens_at', a.opens_at, 'due_at', a.due_at) order by a.due_at), '[]'::jsonb)
  from public.assignments a where a.section_id = p_section
$$;

create or replace function public.is_instructor()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.instructors
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')))
$$;

create or replace function public._need_instructor()
returns void language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_instructor() then
    raise exception 'not_instructor' using errcode = '42501';
  end if;
end $$;

-- ---------- student functions -----------------------------------------
-- Step 1: call with p_pin = null → tells you whether to create or enter a PIN.
-- Step 2: call again with the 4-digit PIN → returns a session token.
create or replace function public.student_login(p_code text, p_no text, p_pin text default null)
returns jsonb language plpgsql volatile security definer
set search_path = public, extensions as $$
declare sec public.sections; st public.students; tok uuid;
begin
  p_no := btrim(coalesce(p_no, ''));
  if p_no !~ '^[0-9]{6}$' then return jsonb_build_object('error', 'bad_number'); end if;

  select * into sec from public.sections where code = lower(btrim(coalesce(p_code,''))) and active;
  if not found then perform pg_sleep(0.4); return jsonb_build_object('error', 'bad_code'); end if;

  select * into st from public.students where section_id = sec.id and student_no = p_no for update;
  if not found then return jsonb_build_object('error', 'not_on_roster', 'section', sec.name); end if;

  if st.locked_until is not null and st.locked_until > now() then
    return jsonb_build_object('error', 'locked', 'until', st.locked_until);
  end if;

  if st.pin_hash is null then
    if p_pin is null then return jsonb_build_object('status', 'set_pin', 'section', sec.name); end if;
    if p_pin !~ '^[0-9]{4}$' then return jsonb_build_object('error', 'bad_pin_format'); end if;
    update public.students
       set pin_hash = crypt(p_pin, gen_salt('bf', 8)), pin_set_at = now(), failed = 0, locked_until = null
     where section_id = sec.id and student_no = p_no;
  else
    if p_pin is null then return jsonb_build_object('status', 'need_pin', 'section', sec.name); end if;
    if crypt(p_pin, st.pin_hash) <> st.pin_hash then
      update public.students
         set failed = st.failed + 1,
             locked_until = case when st.failed + 1 >= 8 then now() + interval '15 minutes' end
       where section_id = sec.id and student_no = p_no;
      return jsonb_build_object('error', 'wrong_pin', 'left', greatest(0, 7 - st.failed));
    end if;
    update public.students set failed = 0, locked_until = null
     where section_id = sec.id and student_no = p_no;
  end if;

  insert into public.sessions(section_id, student_no) values (sec.id, p_no) returning token into tok;
  update public.students set last_seen = now() where section_id = sec.id and student_no = p_no;
  return jsonb_build_object('token', tok, 'section', sec.name, 'student_no', p_no, 'name', st.name);
end $$;

create or replace function public.student_state(p_token uuid)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare s public.sessions; sec public.sections; st public.students;
begin
  s := public._session(p_token);
  select * into sec from public.sections where id = s.section_id;
  select * into st  from public.students where section_id = s.section_id and student_no = s.student_no;
  update public.students set last_seen = now() where section_id = s.section_id and student_no = s.student_no;
  return jsonb_build_object(
    'section', sec.name, 'student_no', s.student_no, 'name', st.name, 'now', now(),
    'assignments', public._assignments_json(s.section_id),
    'trials', coalesce((select jsonb_agg(jsonb_build_object(
        'sample_id', t.sample_id, 'mode', t.mode, 'retest', t.retest, 'cv', t.cv, 'gr', t.gr,
        'plays', t.plays, 'secs', t.secs, 'scale', t.scale, 'created_at', t.created_at) order by t.created_at)
      from public.trials t where t.section_id = s.section_id and t.student_no = s.student_no), '[]'::jsonb));
end $$;

create or replace function public.submit_trial(p_token uuid, p jsonb)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare s public.sessions; k text; v jsonb; new_id bigint; ts timestamptz;
begin
  s := public._session(p_token);
  if coalesce(p ->> 'sample_id', '') !~ '^[A-Z0-9]{2,12}$' then raise exception 'bad_sample'; end if;
  if (select count(*) from public.trials where section_id = s.section_id and student_no = s.student_no
        and created_at > now() - interval '1 minute') > 20 then
    raise exception 'too_fast';
  end if;
  for k, v in select * from jsonb_each(coalesce(p -> 'cv', '{}'::jsonb)) loop
    if k not in ('sev','rou','bre','str','pit','lou') or jsonb_typeof(v) <> 'number'
       or v::numeric < 0 or v::numeric > 100 then raise exception 'bad_cv'; end if;
  end loop;
  for k, v in select * from jsonb_each(coalesce(p -> 'gr', '{}'::jsonb)) loop
    if k not in ('G','R','B','A','S') or jsonb_typeof(v) <> 'number'
       or v::numeric not in (0,1,2,3) then raise exception 'bad_gr'; end if;
  end loop;
  insert into public.trials(section_id, student_no, sample_id, mode, retest, cv, gr, plays, secs, scale)
  values (s.section_id, s.student_no, p ->> 'sample_id', left(p ->> 'mode', 20),
          coalesce((p ->> 'retest')::boolean, false), p -> 'cv', p -> 'gr',
          least(999, greatest(0, coalesce((p ->> 'plays')::int, 0))),
          least(86400, greatest(0, coalesce((p ->> 'secs')::int, 0))), left(p ->> 'scale', 10))
  returning id, created_at into new_id, ts;
  update public.students set last_seen = now() where section_id = s.section_id and student_no = s.student_no;
  return jsonb_build_object('id', new_id, 'created_at', ts);
end $$;

create or replace function public.student_logout(p_token uuid)
returns void language sql volatile security definer set search_path = public as $$
  delete from public.sessions where token = p_token
$$;

-- ---------- instructor functions --------------------------------------
create or replace function public.admin_overview()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform public._need_instructor();
  return jsonb_build_object('sections', coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', x.id, 'name', x.name, 'code', x.code, 'active', x.active,
      'n_students', (select count(*) from public.students s where s.section_id = x.id),
      'n_pin',      (select count(*) from public.students s where s.section_id = x.id and s.pin_hash is not null),
      'n_trials',   (select count(*) from public.trials t where t.section_id = x.id)) order by x.created_at)
    from public.sections x), '[]'::jsonb));
end $$;

create or replace function public.admin_save_section(p_id uuid, p_name text, p_code text, p_active boolean default true)
returns uuid language plpgsql volatile security definer set search_path = public as $$
declare rid uuid;
begin
  perform public._need_instructor();
  if length(btrim(coalesce(p_name,''))) = 0 then raise exception 'name_required'; end if;
  if length(btrim(coalesce(p_code,''))) < 4 then raise exception 'code_too_short'; end if;
  if p_id is null then
    insert into public.sections(name, code, active) values (btrim(p_name), lower(btrim(p_code)), p_active) returning id into rid;
  else
    update public.sections set name = btrim(p_name), code = lower(btrim(p_code)), active = p_active
     where id = p_id returning id into rid;
  end if;
  return rid;
end $$;

create or replace function public.admin_delete_section(p_id uuid)
returns void language plpgsql volatile security definer set search_path = public as $$
begin
  perform public._need_instructor();
  delete from public.trials where section_id = p_id;
  delete from public.sections where id = p_id;
end $$;

-- p_students: [{"no":"158537","name":"..."}, ...]
create or replace function public.admin_set_roster(p_section uuid, p_students jsonb, p_remove_missing boolean default false)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare added int := 0; updated int := 0; removed int := 0; r jsonb; n text;
begin
  perform public._need_instructor();
  for r in select * from jsonb_array_elements(p_students) loop
    n := btrim(r ->> 'no');
    if n !~ '^[0-9]{6}$' then continue; end if;
    if exists (select 1 from public.students where section_id = p_section and student_no = n) then
      update public.students set name = coalesce(nullif(btrim(r ->> 'name'), ''), name)
       where section_id = p_section and student_no = n;
      updated := updated + 1;
    else
      insert into public.students(section_id, student_no, name) values (p_section, n, nullif(btrim(r ->> 'name'), ''));
      added := added + 1;
    end if;
  end loop;
  if p_remove_missing then
    delete from public.students
     where section_id = p_section
       and student_no not in (select btrim(x ->> 'no') from jsonb_array_elements(p_students) x);
    get diagnostics removed = row_count;
  end if;
  return jsonb_build_object('added', added, 'updated', updated, 'removed', removed);
end $$;

create or replace function public.admin_remove_student(p_section uuid, p_no text)
returns void language plpgsql volatile security definer set search_path = public as $$
begin
  perform public._need_instructor();
  delete from public.trials   where section_id = p_section and student_no = p_no;
  delete from public.students where section_id = p_section and student_no = p_no;
end $$;

create or replace function public.admin_reset_pin(p_section uuid, p_no text)
returns void language plpgsql volatile security definer set search_path = public as $$
begin
  perform public._need_instructor();
  update public.students set pin_hash = null, pin_set_at = null, failed = 0, locked_until = null
   where section_id = p_section and student_no = p_no;
  delete from public.sessions where section_id = p_section and student_no = p_no;
end $$;

create or replace function public.admin_section_data(p_section uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform public._need_instructor();
  return jsonb_build_object(
    'assignments', public._assignments_json(p_section),
    'students', coalesce((select jsonb_agg(jsonb_build_object(
        'no', s.student_no, 'name', s.name, 'pin', s.pin_hash is not null, 'pin_set_at', s.pin_set_at,
        'last_seen', s.last_seen, 'locked', s.locked_until > now()) order by s.student_no)
      from public.students s where s.section_id = p_section), '[]'::jsonb),
    'trials', coalesce((select jsonb_agg(jsonb_build_object(
        'no', t.student_no, 'sample_id', t.sample_id, 'mode', t.mode, 'retest', t.retest,
        'cv', t.cv, 'gr', t.gr, 'plays', t.plays, 'secs', t.secs, 'created_at', t.created_at) order by t.created_at)
      from public.trials t where t.section_id = p_section), '[]'::jsonb));
end $$;

create or replace function public.admin_save_assignment(p jsonb)
returns uuid language plpgsql volatile security definer set search_path = public as $$
declare rid uuid; ids text[];
begin
  perform public._need_instructor();
  ids := coalesce((select array_agg(x) from jsonb_array_elements_text(coalesce(p -> 'sample_ids', '[]'::jsonb)) x), '{}');
  if (p ->> 'id') is null then
    insert into public.assignments(section_id, title, notes, kind, n_required, sample_ids, opens_at, due_at)
    values ((p ->> 'section_id')::uuid, p ->> 'title', p ->> 'notes', coalesce(p ->> 'kind', 'guided'),
            coalesce((p ->> 'n_required')::int, 10), ids,
            coalesce((p ->> 'opens_at')::timestamptz, now()), (p ->> 'due_at')::timestamptz)
    returning id into rid;
  else
    update public.assignments set title = p ->> 'title', notes = p ->> 'notes', kind = coalesce(p ->> 'kind', kind),
           n_required = coalesce((p ->> 'n_required')::int, n_required), sample_ids = ids,
           opens_at = coalesce((p ->> 'opens_at')::timestamptz, opens_at), due_at = (p ->> 'due_at')::timestamptz
     where id = (p ->> 'id')::uuid returning id into rid;
  end if;
  return rid;
end $$;

create or replace function public.admin_delete_assignment(p_id uuid)
returns void language plpgsql volatile security definer set search_path = public as $$
begin
  perform public._need_instructor();
  delete from public.assignments where id = p_id;
end $$;

-- Deletes one student's ratings but keeps the student and their PIN.
create or replace function public.admin_clear_work(p_section uuid, p_no text)
returns int language plpgsql volatile security definer set search_path = public as $$
declare n int;
begin
  perform public._need_instructor();
  delete from public.trials where section_id = p_section and student_no = p_no;
  get diagnostics n = row_count;
  return n;
end $$;

-- ---------- who may call what ------------------------------------------
grant usage on schema public to anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.student_login(text, text, text)  to anon, authenticated;
grant execute on function public.student_state(uuid)              to anon, authenticated;
grant execute on function public.submit_trial(uuid, jsonb)        to anon, authenticated;
grant execute on function public.student_logout(uuid)             to anon, authenticated;
grant execute on function public.is_instructor()                  to authenticated;
grant execute on function public.admin_overview()                 to authenticated;
grant execute on function public.admin_save_section(uuid, text, text, boolean) to authenticated;
grant execute on function public.admin_delete_section(uuid)       to authenticated;
grant execute on function public.admin_set_roster(uuid, jsonb, boolean) to authenticated;
grant execute on function public.admin_remove_student(uuid, text) to authenticated;
grant execute on function public.admin_reset_pin(uuid, text)      to authenticated;
grant execute on function public.admin_clear_work(uuid, text)     to authenticated;
grant execute on function public.admin_section_data(uuid)         to authenticated;
grant execute on function public.admin_save_assignment(jsonb)     to authenticated;
grant execute on function public.admin_delete_assignment(uuid)    to authenticated;

-- Done. You should see "Success. No rows returned".
