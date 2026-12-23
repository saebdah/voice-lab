-- =====================================================================
--  Voice Listening Lab — update 004: "Measure" page
--  Equipment-free voice measures (MPT, s/z ratio, pitch range, speaking F0,
--  DDK rates). Run once in the SQL Editor after 002. Safe to run again.
--  Audio never reaches the database: only the numbers are stored.
-- =====================================================================

create table if not exists public.measures (
  id          bigint generated always as identity primary key,
  section_id  uuid not null,
  student_no  text not null,
  task        text not null check (task in ('mpt','vq','sz','glide','speech','ddk')),
  m           jsonb not null,
  created_at  timestamptz not null default now(),
  foreign key (section_id, student_no) references public.students on delete cascade
);
create index if not exists measures_sec_idx on public.measures(section_id, student_no, created_at);
alter table public.measures enable row level security;
revoke all on public.measures from anon, authenticated;

create or replace function public._measures_json(p_section uuid, p_no text)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'no', x.student_no, 'task', x.task, 'm', x.m, 'created_at', x.created_at) order by x.created_at), '[]'::jsonb)
  from public.measures x
  where x.section_id = p_section and (p_no is null or x.student_no = p_no)
$$;

create or replace function public.submit_measure(p_token uuid, p_task text, p jsonb)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare s public.sessions; n int; ts timestamptz;
begin
  s := public._session(p_token);
  if p_task not in ('mpt','sz','glide','speech','ddk') then return jsonb_build_object('error', 'bad_task'); end if;
  if p is null or jsonb_typeof(p) <> 'object' or length(p::text) > 3000 then return jsonb_build_object('error', 'bad_data'); end if;
  select count(*) into n from public.measures where section_id = s.section_id and student_no = s.student_no and task = p_task;
  if n >= 20 then return jsonb_build_object('error', 'limit'); end if;
  insert into public.measures(section_id, student_no, task, m) values (s.section_id, s.student_no, p_task, p)
  returning created_at into ts;
  return jsonb_build_object('created_at', ts);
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
    'max_recordings', sec.max_recordings,
    'recordings', public._recordings_json(s.section_id, s.student_no),
    'measures', public._measures_json(s.section_id, s.student_no),
    'assignments', public._assignments_json(s.section_id),
    'trials', coalesce((select jsonb_agg(jsonb_build_object(
        'sample_id', t.sample_id, 'mode', t.mode, 'retest', t.retest, 'cv', t.cv, 'gr', t.gr,
        'plays', t.plays, 'secs', t.secs, 'scale', t.scale, 'created_at', t.created_at) order by t.created_at)
      from public.trials t where t.section_id = s.section_id and t.student_no = s.student_no), '[]'::jsonb));
end $$;

create or replace function public.admin_section_data(p_section uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform public._need_instructor();
  return jsonb_build_object(
    'max_recordings', (select max_recordings from public.sections where id = p_section),
    'recordings', public._recordings_json(p_section, null),
    'measures', public._measures_json(p_section, null),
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

-- Clear work also clears the student's measures.
create or replace function public.admin_clear_work(p_section uuid, p_no text)
returns int language plpgsql volatile security definer set search_path = public as $$
declare n int;
begin
  perform public._need_instructor();
  delete from public.trials where section_id = p_section and student_no = p_no;
  get diagnostics n = row_count;
  delete from public.recordings where section_id = p_section and student_no = p_no;
  delete from public.measures where section_id = p_section and student_no = p_no;
  return n;
end $$;

revoke execute on function public._measures_json(uuid, text) from public, anon, authenticated;
revoke execute on function public.submit_measure(uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.submit_measure(uuid, text, jsonb) to anon, authenticated;

-- Done. You should see "Success. No rows returned".
