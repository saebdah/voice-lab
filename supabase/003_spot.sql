-- =====================================================================
--  SPOT (Swallowing and Phonation Overlap Team) — availability polls
--  and join requests. Run once in the Supabase SQL Editor. Safe to re-run.
--  Anyone with the link can submit; only instructors can read results.
-- =====================================================================

create table if not exists public.spot_polls (
  id          text primary key,
  title       text not null,
  slots       jsonb not null,          -- ["2026-12-28T10:00", …] Amman local time
  open        boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists public.spot_availability (
  poll_id     text not null references public.spot_polls(id) on delete cascade,
  student_no  text not null check (student_no ~ '^[0-9]{6}$'),
  name        text not null,
  slots       jsonb not null,
  note        text,
  updated_at  timestamptz not null default now(),
  primary key (poll_id, student_no)
);

create table if not exists public.spot_join (
  id          bigint generated always as identity primary key,
  student_no  text not null check (student_no ~ '^[0-9]{6}$'),
  name        text not null,
  email       text,
  program     text,
  interests   text,
  created_at  timestamptz not null default now()
);

alter table public.spot_polls        enable row level security;
alter table public.spot_availability enable row level security;
alter table public.spot_join         enable row level security;
revoke all on public.spot_polls, public.spot_availability, public.spot_join from anon, authenticated;

-- First meeting poll: 28–30 December 2026, half-hour start times 09:00–16:30 (Amman time)
insert into public.spot_polls(id, title, slots) values (
  'first-meeting-2026-12', 'SPOT first meeting',
  (select jsonb_agg(to_char(d + make_interval(mins => m), 'YYYY-MM-DD"T"HH24:MI') order by d, m)
     from generate_series('2026-12-28'::date, '2026-12-30'::date, '1 day') d,
          generate_series(540, 990, 30) m))
on conflict (id) do update set slots = excluded.slots;

create or replace function public.spot_get_poll(p_id text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', id, 'title', title, 'slots', slots, 'open', open,
           'responses', (select count(*) from public.spot_availability a where a.poll_id = p.id))
  from public.spot_polls p where p.id = p_id
$$;

create or replace function public.spot_submit_availability(p_id text, p_no text, p_name text, p_slots jsonb, p_note text default null)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare pl public.spot_polls; bad int;
begin
  select * into pl from public.spot_polls where id = p_id;
  if not found or not pl.open then return jsonb_build_object('error', 'closed'); end if;
  p_no := btrim(coalesce(p_no, ''));
  if p_no !~ '^[0-9]{6}$' then return jsonb_build_object('error', 'bad_number'); end if;
  if length(btrim(coalesce(p_name, ''))) < 2 or length(p_name) > 80 then return jsonb_build_object('error', 'bad_name'); end if;
  if jsonb_typeof(p_slots) <> 'array' or jsonb_array_length(p_slots) > 200 then return jsonb_build_object('error', 'bad_slots'); end if;
  select count(*) into bad from jsonb_array_elements_text(p_slots) s where not (pl.slots ? s);
  if bad > 0 then return jsonb_build_object('error', 'bad_slots'); end if;
  insert into public.spot_availability(poll_id, student_no, name, slots, note, updated_at)
  values (p_id, p_no, btrim(p_name), p_slots, left(nullif(btrim(p_note), ''), 300), now())
  on conflict (poll_id, student_no) do update
    set name = excluded.name, slots = excluded.slots, note = excluded.note, updated_at = now();
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.spot_submit_join(p_no text, p_name text, p_email text, p_program text, p_interests text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
begin
  p_no := btrim(coalesce(p_no, ''));
  if p_no !~ '^[0-9]{6}$' then return jsonb_build_object('error', 'bad_number'); end if;
  if length(btrim(coalesce(p_name, ''))) < 2 or length(p_name) > 80 then return jsonb_build_object('error', 'bad_name'); end if;
  if (select count(*) from public.spot_join where student_no = p_no) >= 3 then return jsonb_build_object('error', 'already'); end if;
  insert into public.spot_join(student_no, name, email, program, interests)
  values (p_no, btrim(p_name), left(nullif(btrim(p_email), ''), 120), left(nullif(btrim(p_program), ''), 120), left(nullif(btrim(p_interests), ''), 1000));
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.spot_admin_results(p_id text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform public._need_instructor();
  return jsonb_build_object(
    'poll', public.spot_get_poll(p_id),
    'responses', coalesce((select jsonb_agg(jsonb_build_object('no', student_no, 'name', name, 'slots', slots, 'note', note, 'updated_at', updated_at) order by updated_at)
                  from public.spot_availability where poll_id = p_id), '[]'::jsonb),
    'join', coalesce((select jsonb_agg(jsonb_build_object('no', student_no, 'name', name, 'email', email, 'program', program, 'interests', interests, 'created_at', created_at) order by created_at)
                  from public.spot_join), '[]'::jsonb));
end $$;

create or replace function public.spot_admin_set_open(p_id text, p_open boolean)
returns void language plpgsql volatile security definer set search_path = public as $$
begin
  perform public._need_instructor();
  update public.spot_polls set open = p_open where id = p_id;
end $$;

revoke execute on function public.spot_get_poll(text) from public, anon, authenticated;
revoke execute on function public.spot_submit_availability(text, text, text, jsonb, text) from public, anon, authenticated;
revoke execute on function public.spot_submit_join(text, text, text, text, text) from public, anon, authenticated;
revoke execute on function public.spot_admin_results(text) from public, anon, authenticated;
revoke execute on function public.spot_admin_set_open(text, boolean) from public, anon, authenticated;
grant execute on function public.spot_get_poll(text) to anon, authenticated;
grant execute on function public.spot_submit_availability(text, text, text, jsonb, text) to anon, authenticated;
grant execute on function public.spot_submit_join(text, text, text, text, text) to anon, authenticated;
grant execute on function public.spot_admin_results(text) to authenticated;
grant execute on function public.spot_admin_set_open(text, boolean) to authenticated;

-- Done. You should see "Success. No rows returned".
