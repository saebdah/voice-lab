-- =====================================================================
--  Voice Listening Lab — update 002: "My voice" recordings
--  Run once in the SQL Editor after setup.sql. Safe to run again.
--  The audio itself never reaches the database: it stays on the student's
--  device. Only the measurements and the student's self-rating are stored.
-- =====================================================================

alter table public.sections add column if not exists max_recordings int not null default 2;

create table if not exists public.recordings (
  id          bigint generated always as identity primary key,
  section_id  uuid not null,
  student_no  text not null,
  m           jsonb,          -- measurements (duration, F0, voiced time …)
  self_cv     jsonb,          -- student's CAPE-V self-rating
  self_gr     jsonb,          -- student's GRBAS self-rating
  created_at  timestamptz not null default now(),
  foreign key (section_id, student_no) references public.students on delete cascade
);
alter table public.recordings enable row level security;
revoke all on public.recordings from anon, authenticated;

create or replace function public._recordings_json(p_section uuid, p_no text)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'no', r.student_no, 'm', r.m, 'self_cv', r.self_cv, 'self_gr', r.self_gr,
           'created_at', r.created_at) order by r.created_at), '[]'::jsonb)
  from public.recordings r
  where r.section_id = p_section and (p_no is null or r.student_no = p_no)
$$;

create or replace function public.submit_recording(p_token uuid, p jsonb)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare s public.sessions; mx int; n int; new_id bigint; ts timestamptz;
begin
  s := public._session(p_token);
  if length(p::text) > 6000 then raise exception 'too_large'; end if;
  select max_recordings into mx from public.sections where id = s.section_id;
  select count(*) into n from public.recordings where section_id = s.section_id and student_no = s.student_no;
  if n >= mx then return jsonb_build_object('error', 'limit', 'max', mx); end if;
  insert into public.recordings(section_id, student_no, m, self_cv, self_gr)
  values (s.section_id, s.student_no, p -> 'm', p -> 'self_cv', p -> 'self_gr')
  returning id, created_at into new_id, ts;
  return jsonb_build_object('id', new_id, 'created_at', ts, 'used', n + 1, 'max', mx);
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

-- Clear work now also clears the student's recording records.
create or replace function public.admin_clear_work(p_section uuid, p_no text)
returns int language plpgsql volatile security definer set search_path = public as $$
declare n int;
begin
  perform public._need_instructor();
  delete from public.trials where section_id = p_section and student_no = p_no;
  get diagnostics n = row_count;
  delete from public.recordings where section_id = p_section and student_no = p_no;
  return n;
end $$;

create or replace function public.admin_set_max_recordings(p_section uuid, p_max int)
returns void language plpgsql volatile security definer set search_path = public as $$
begin
  perform public._need_instructor();
  update public.sections set max_recordings = greatest(0, least(20, p_max)) where id = p_section;
end $$;

revoke execute on function public._recordings_json(uuid, text) from public, anon, authenticated;
revoke execute on function public.submit_recording(uuid, jsonb) from public, anon, authenticated;
revoke execute on function public.admin_set_max_recordings(uuid, int) from public, anon, authenticated;
grant execute on function public.submit_recording(uuid, jsonb) to anon, authenticated;
grant execute on function public.admin_set_max_recordings(uuid, int) to authenticated;

-- Done. You should see "Success. No rows returned".
