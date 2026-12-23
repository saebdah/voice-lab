-- =====================================================================
--  Voice Listening Lab — update 005: voice quality task (CPPS and HNR)
--  Adds the task "vq" to the Measure page. Run once after 004. Safe to run again.
-- =====================================================================
alter table public.measures drop constraint if exists measures_task_check;
alter table public.measures add constraint measures_task_check check (task in ('mpt','vq','sz','glide','speech','ddk'));

create or replace function public.submit_measure(p_token uuid, p_task text, p jsonb)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare s public.sessions; n int; ts timestamptz;
begin
  s := public._session(p_token);
  if p_task not in ('mpt','vq','sz','glide','speech','ddk') then return jsonb_build_object('error', 'bad_task'); end if;
  if p is null or jsonb_typeof(p) <> 'object' or length(p::text) > 3000 then return jsonb_build_object('error', 'bad_data'); end if;
  select count(*) into n from public.measures where section_id = s.section_id and student_no = s.student_no and task = p_task;
  if n >= 20 then return jsonb_build_object('error', 'limit'); end if;
  insert into public.measures(section_id, student_no, task, m) values (s.section_id, s.student_no, p_task, p)
  returning created_at into ts;
  return jsonb_build_object('created_at', ts);
end $$;

-- Done. You should see "Success. No rows returned".
