-- IDEA-EG Website project ONLY (qqdqkpdclkvppdilbjdg) — run in SQL Editor
-- Live Q&A / quiz system (QR check-in, per-question timer, live results, lucky draw)

create table if not exists public.quiz_sessions(
 id uuid primary key default gen_random_uuid(),
 slug text unique not null,
 title text not null default '',
 doctor_name text default '',
 status text not null default 'draft' check (status in ('draft','live','ended')),
 current_question_id uuid,
 current_deadline timestamptz,
 reveal boolean not null default false,
 speed_scoring boolean not null default false,
 participant_fields jsonb not null default '[
   {"key":"name","label_ar":"الاسم","type":"text","required":true},
   {"key":"phone","label_ar":"رقم التليفون","type":"tel","required":true},
   {"key":"specialty","label_ar":"التخصص","type":"text","required":true},
   {"key":"email","label_ar":"الإيميل","type":"email","required":false}
 ]'::jsonb,
 header_image_url text default '',
 footer_image_url text default '',
 theme_color text default '#E8631E',
 sound_url text default '',
 host_token text default encode(gen_random_bytes(8),'hex'),
 host_token_2 text default encode(gen_random_bytes(8),'hex'),
 show_timer boolean not null default true,
 header_text text default 'IDEA-EG · أسئلة وإجابات مباشرة',
 lang text not null default 'ar',
 registration_minutes int,
 live_started_at timestamptz,
 bg_image_url text default '',
 bg_opacity int not null default 100 check (bg_opacity between 0 and 100),
 created_at timestamptz default now());

-- run once on an existing database that was created before these columns existed:
-- alter table public.quiz_sessions
--   add column if not exists header_image_url text default '',
--   add column if not exists footer_image_url text default '',
--   add column if not exists theme_color text default '#E8631E',
--   add column if not exists sound_url text default '',
--   add column if not exists host_token text default encode(gen_random_bytes(8),'hex');
-- alter table public.quiz_sessions add column if not exists host_token_2 text default encode(gen_random_bytes(8),'hex');
-- update public.quiz_sessions set host_token_2 = encode(gen_random_bytes(8),'hex') where host_token_2 is null or host_token_2 = '';
-- note: every host_* RPC below checks BOTH host_token and host_token_2 — a co-host link using
-- host_token_2 has the exact same permissions as the main doctor/host link.
-- update public.quiz_sessions set host_token = encode(gen_random_bytes(8),'hex') where host_token is null or host_token = '';
-- create unique index if not exists quiz_sessions_host_token_idx on public.quiz_sessions(host_token);
-- alter table public.quiz_sessions
--   add column if not exists show_timer boolean not null default true,
--   add column if not exists header_text text default 'IDEA-EG · أسئلة وإجابات مباشرة';
-- alter table public.quiz_sessions add column if not exists lang text not null default 'ar';
-- alter table public.quiz_sessions
--   add column if not exists registration_minutes int,
--   add column if not exists live_started_at timestamptz;
-- alter table public.quiz_sessions
--   add column if not exists bg_image_url text default '',
--   add column if not exists bg_opacity int not null default 100;
-- alter table public.quiz_sessions drop constraint if exists quiz_sessions_bg_opacity_check;
-- alter table public.quiz_sessions add constraint quiz_sessions_bg_opacity_check check (bg_opacity between 0 and 100);

create table if not exists public.quiz_questions(
 id uuid primary key default gen_random_uuid(),
 session_id uuid not null references public.quiz_sessions(id) on delete cascade,
 sort_order int not null default 0,
 text text not null default '',
 image_url text default '',
 video_url text default '',
 qtype text not null default 'mcq' check (qtype in ('mcq','truefalse','open','poll')),
 options jsonb not null default '[]'::jsonb,
 correct_option_id text,
 timer_seconds int not null default 20,
 reveal_mode text not null default 'show_result' check (reveal_mode in ('show_result','auto_next')),
 created_at timestamptz default now());
create index if not exists quiz_q_session_idx on public.quiz_questions(session_id, sort_order);

-- run once on an existing database that was created before these columns/values existed:
-- alter table public.quiz_questions add column if not exists video_url text default '';
-- alter table public.quiz_questions drop constraint if exists quiz_questions_qtype_check;
-- alter table public.quiz_questions add constraint quiz_questions_qtype_check check (qtype in ('mcq','truefalse','open','poll'));

create table if not exists public.quiz_teams(
 id uuid primary key default gen_random_uuid(),
 session_id uuid not null references public.quiz_sessions(id) on delete cascade,
 name text default '',
 slug text not null,
 created_at timestamptz default now(),
 unique(session_id, slug));

alter table public.quiz_sessions
  add constraint quiz_sessions_current_question_fk
  foreign key (current_question_id) references public.quiz_questions(id) on delete set null;

create table if not exists public.quiz_participants(
 id uuid primary key default gen_random_uuid(),
 session_id uuid not null references public.quiz_sessions(id) on delete cascade,
 device_token text not null,
 name text not null default '',
 phone text default '',
 specialty text default '',
 email text default '',
 extra jsonb not null default '{}'::jsonb,
 team_id uuid references public.quiz_teams(id) on delete set null,
 created_at timestamptz default now(),
 unique(session_id, device_token));

-- alter table public.quiz_participants add column if not exists team_id uuid references public.quiz_teams(id) on delete set null;

create table if not exists public.quiz_answers(
 id uuid primary key default gen_random_uuid(),
 session_id uuid not null references public.quiz_sessions(id) on delete cascade,
 question_id uuid not null references public.quiz_questions(id) on delete cascade,
 participant_id uuid not null references public.quiz_participants(id) on delete cascade,
 answer_option_id text,
 answer_text text,
 is_correct boolean,
 response_ms int,
 created_at timestamptz default now(),
 unique(question_id, participant_id));
create index if not exists quiz_a_question_idx on public.quiz_answers(question_id);
create index if not exists quiz_a_session_idx on public.quiz_answers(session_id);

alter table public.quiz_sessions enable row level security;
alter table public.quiz_questions enable row level security;
alter table public.quiz_participants enable row level security;
alter table public.quiz_answers enable row level security;
alter table public.quiz_teams enable row level security;

create policy "quiz sessions public read" on public.quiz_sessions for select using (status in ('live','ended') or auth.role()='authenticated');
create policy "quiz sessions admin all" on public.quiz_sessions for all to authenticated using (true) with check (true);
create policy "quiz questions admin all" on public.quiz_questions for all to authenticated using (true) with check (true);
create policy "quiz participants admin all" on public.quiz_participants for all to authenticated using (true) with check (true);
create policy "quiz answers admin all" on public.quiz_answers for all to authenticated using (true) with check (true);
create policy "quiz teams admin all" on public.quiz_teams for all to authenticated using (true) with check (true);
-- note: quiz_teams has no public/anon read policy — team names are resolved only inside
-- register_quiz_participant (security definer), never via a direct anon table read.

-- ---------- public RPCs (security definer; anon never gets direct table access) ----------

-- note: register_quiz_participant takes a 4th param (p_team_slug) — if updating an existing
-- database, drop the old 3-arg version first (CREATE OR REPLACE cannot add new parameters):
-- drop function if exists public.register_quiz_participant(uuid,text,jsonb);
create or replace function public.register_quiz_participant(p_session uuid, p_device text, p_data jsonb, p_team_slug text default null)
returns json language plpgsql security definer set search_path=public as $$
declare s quiz_sessions; f jsonb; existing quiz_participants; pid uuid; team_row quiz_teams; tid uuid; tname text;
 nm text; ph text; sp text; em text; ex jsonb := '{}'::jsonb; k text; v text; req boolean; fld jsonb;
begin
 select * into s from quiz_sessions where id=p_session;
 if not found then return json_build_object('error','not_found'); end if;
 if s.status='ended' then return json_build_object('error','ended'); end if;
 if coalesce(trim(p_device),'')='' then return json_build_object('error','invalid_device'); end if;

 select * into existing from quiz_participants where session_id=p_session and device_token=p_device;
 if found then
  tname := null;
  if existing.team_id is not null then
   select name into tname from quiz_teams where id=existing.team_id;
  end if;
  return json_build_object('id',existing.id,'name',existing.name,'already',true,'team_name',tname);
 end if;

 if s.registration_minutes is not null and s.registration_minutes>0 and s.live_started_at is not null
    and now() > s.live_started_at + (s.registration_minutes || ' minutes')::interval then
  return json_build_object('error','registration_closed');
 end if;

 tid := null; tname := null;
 if coalesce(trim(p_team_slug),'')<>'' then
  select * into team_row from quiz_teams where session_id=p_session and slug=p_team_slug;
  if found then tid := team_row.id; tname := team_row.name; end if;
 end if;

 nm := coalesce(p_data->>'name','');
 ph := coalesce(p_data->>'phone','');
 sp := coalesce(p_data->>'specialty','');
 em := coalesce(p_data->>'email','');

 for fld in select * from jsonb_array_elements(s.participant_fields)
 loop
  k := fld->>'key';
  req := coalesce((fld->>'required')::boolean,false);
  if k in ('name','phone','specialty','email') then
   v := case k when 'name' then nm when 'phone' then ph when 'specialty' then sp when 'email' then em end;
  else
   v := coalesce(p_data->>k,'');
   if coalesce(trim(v),'')<>'' then ex := jsonb_set(ex, array[k], to_jsonb(v)); end if;
  end if;
  if req and coalesce(trim(v),'')='' then
   return json_build_object('error','missing_field','field',k);
  end if;
 end loop;

 insert into quiz_participants(session_id,device_token,name,phone,specialty,email,extra,team_id)
 values (p_session, p_device, trim(nm), trim(ph), trim(sp), trim(em), ex, tid)
 returning id into pid;
 return json_build_object('id',pid,'name',nm,'already',false,'team_name',tname);
end $$;

create or replace function public.get_quiz_public_state(p_session uuid, p_device text)
returns json language plpgsql security definer set search_path=public as $$
declare s quiz_sessions; q quiz_questions; part quiz_participants; my_ans quiz_answers;
 opts jsonb; tally jsonb := '[]'::jsonb; total int := 0; row_rec record; has_part boolean;
 fin_correct int; fin_total int;
begin
 select * into s from quiz_sessions where id=p_session;
 if not found then return json_build_object('error','not_found'); end if;

 select * into part from quiz_participants where session_id=p_session and device_token=p_device;
 has_part := found;

 if s.status='ended' then
  if has_part then
   select count(*) filter (where is_correct), count(*) into fin_correct, fin_total
    from quiz_answers where participant_id=part.id and session_id=p_session;
  end if;
  return json_build_object('status',s.status,'title',s.title,'question',null,'registered',has_part,
   'final_score', case when has_part then json_build_object('correct',coalesce(fin_correct,0),'total',coalesce(fin_total,0)) else null end);
 end if;

 if s.current_question_id is null then
  return json_build_object('status',s.status,'title',s.title,'question',null,'registered', has_part);
 end if;

 select * into q from quiz_questions where id=s.current_question_id;
 opts := q.options;

 if s.reveal then
  select count(*) into total from quiz_answers where question_id=q.id;
  for row_rec in
   select coalesce(answer_option_id,'') as oid, count(*) as c
   from quiz_answers where question_id=q.id group by answer_option_id
  loop
   tally := tally || jsonb_build_object('option_id', row_rec.oid, 'count', row_rec.c);
  end loop;
 end if;

 if part.id is not null then
  select * into my_ans from quiz_answers where question_id=q.id and participant_id=part.id;
 end if;

 return json_build_object(
  'status', s.status,
  'title', s.title,
  'reveal', s.reveal,
  'deadline', s.current_deadline,
  'registered', part.id is not null,
  'question', json_build_object(
    'id', q.id, 'text', q.text, 'image_url', q.image_url, 'video_url', q.video_url, 'qtype', q.qtype,
    'options', opts, 'timer_seconds', q.timer_seconds,
    'correct_option_id', case when s.reveal then q.correct_option_id else null end,
    'tally', case when s.reveal then tally else null end,
    'total_answers', case when s.reveal then total else null end
  ),
  'my_answer', case when my_ans.id is not null then json_build_object('option_id',my_ans.answer_option_id,'text',my_ans.answer_text,'is_correct',my_ans.is_correct) else null end
 );
end $$;

create or replace function public.submit_quiz_answer(p_session uuid, p_device text, p_question uuid, p_option text, p_text text, p_ms int)
returns json language plpgsql security definer set search_path=public as $$
declare s quiz_sessions; q quiz_questions; part quiz_participants; correct boolean;
begin
 select * into s from quiz_sessions where id=p_session;
 if not found then return json_build_object('error','not_found'); end if;
 if s.current_question_id is distinct from p_question then return json_build_object('error','not_current'); end if;
 if s.reveal then return json_build_object('error','closed'); end if;

 select * into part from quiz_participants where session_id=p_session and device_token=p_device;
 if not found then return json_build_object('error','not_registered'); end if;

 select * into q from quiz_questions where id=p_question;
 if not found then return json_build_object('error','not_found'); end if;

 if q.qtype in ('open','poll') then
  correct := null;
 else
  correct := (q.correct_option_id is not null and q.correct_option_id = p_option);
 end if;

 insert into quiz_answers(session_id,question_id,participant_id,answer_option_id,answer_text,is_correct,response_ms)
 values (p_session, p_question, part.id, p_option, p_text, correct, p_ms)
 on conflict (question_id, participant_id) do nothing;

 if not found then
  return json_build_object('error','already_answered');
 end if;
 return json_build_object('ok',true,'is_correct',correct);
end $$;

grant execute on function public.register_quiz_participant(uuid,text,jsonb,text) to anon, authenticated;
grant execute on function public.get_quiz_public_state(uuid,text) to anon, authenticated;
grant execute on function public.submit_quiz_answer(uuid,text,uuid,text,text,int) to anon, authenticated;

-- ---------- doctor/host screen RPCs (token-authorized, no Supabase Auth needed) ----------

create or replace function public.host_get_state(p_session uuid, p_token text)
returns json language plpgsql security definer set search_path=public as $$
declare s quiz_sessions; cur quiz_questions; nxt quiz_questions; total int := 0; answered int := 0;
 tally jsonb := '[]'::jsonb; tally_total int := 0; row_rec record;
begin
 select * into s from quiz_sessions where id=p_session;
 if not found or (coalesce(s.host_token,'')='' or s.host_token<>coalesce(p_token,'')) and (coalesce(s.host_token_2,'')='' or s.host_token_2<>coalesce(p_token,'')) then
  return json_build_object('error','forbidden');
 end if;

 if s.current_question_id is not null then
  select * into cur from quiz_questions where id=s.current_question_id;
 end if;

 select * into nxt from quiz_questions where session_id=p_session
   and (s.current_question_id is null or sort_order > (select sort_order from quiz_questions where id=s.current_question_id))
 order by sort_order asc limit 1;

 select count(*) into total from quiz_participants where session_id=p_session;
 if cur.id is not null then
  select count(*) into answered from quiz_answers where question_id=cur.id;
 end if;

 if cur.id is not null and s.reveal then
  select count(*) into tally_total from quiz_answers where question_id=cur.id;
  for row_rec in
   select coalesce(answer_option_id,'') as oid, count(*) as c
   from quiz_answers where question_id=cur.id group by answer_option_id
  loop
   tally := tally || jsonb_build_object('option_id', row_rec.oid, 'count', row_rec.c);
  end loop;
 end if;

 return json_build_object(
  'status', s.status, 'title', s.title, 'doctor_name', s.doctor_name,
  'reveal', s.reveal, 'deadline', s.current_deadline, 'show_timer', s.show_timer, 'lang', s.lang,
  'bg_image_url', s.bg_image_url, 'bg_opacity', s.bg_opacity,
  'total_participants', total, 'answered_current', answered,
  'current_question', case when cur.id is not null then json_build_object(
    'id',cur.id,'text',cur.text,'image_url',cur.image_url,'video_url',cur.video_url,'qtype',cur.qtype,
    'options',cur.options,'correct_option_id',cur.correct_option_id,
    'timer_seconds',cur.timer_seconds,'reveal_mode',cur.reveal_mode,
    'tally', case when s.reveal then tally else null end,
    'total_answers', case when s.reveal then tally_total else null end
  ) else null end,
  'next_question', case when nxt.id is not null then json_build_object(
    'id',nxt.id,'text',nxt.text,'image_url',nxt.image_url,'video_url',nxt.video_url,'qtype',nxt.qtype,
    'options',nxt.options,'correct_option_id',nxt.correct_option_id,
    'timer_seconds',nxt.timer_seconds,'reveal_mode',nxt.reveal_mode
  ) else null end
 );
end $$;

-- note: host_save_question takes a 9th param (p_video_url) — if updating an existing
-- database, drop the old 8-arg version first (CREATE OR REPLACE cannot add new parameters):
-- drop function if exists public.host_save_question(uuid,text,uuid,text,jsonb,text,int,text);
create or replace function public.host_save_question(p_session uuid, p_token text, p_question uuid, p_text text, p_options jsonb, p_correct text, p_timer int, p_reveal_mode text, p_video_url text default null)
returns json language plpgsql security definer set search_path=public as $$
declare s quiz_sessions;
begin
 select * into s from quiz_sessions where id=p_session;
 if not found or (coalesce(s.host_token,'')='' or s.host_token<>coalesce(p_token,'')) and (coalesce(s.host_token_2,'')='' or s.host_token_2<>coalesce(p_token,'')) then
  return json_build_object('error','forbidden');
 end if;
 update quiz_questions set
  text=coalesce(p_text,text),
  options=coalesce(p_options,options),
  correct_option_id=p_correct,
  timer_seconds=coalesce(p_timer,timer_seconds),
  reveal_mode=coalesce(p_reveal_mode,reveal_mode),
  video_url=coalesce(p_video_url,video_url)
 where id=p_question and session_id=p_session;
 if not found then return json_build_object('error','not_found'); end if;
 return json_build_object('ok',true);
end $$;

create or replace function public.host_next(p_session uuid, p_token text)
returns json language plpgsql security definer set search_path=public as $$
declare s quiz_sessions; nxt quiz_questions;
begin
 select * into s from quiz_sessions where id=p_session;
 if not found or (coalesce(s.host_token,'')='' or s.host_token<>coalesce(p_token,'')) and (coalesce(s.host_token_2,'')='' or s.host_token_2<>coalesce(p_token,'')) then
  return json_build_object('error','forbidden');
 end if;
 select * into nxt from quiz_questions where session_id=p_session
   and (s.current_question_id is null or sort_order > (select sort_order from quiz_questions where id=s.current_question_id))
 order by sort_order asc limit 1;
 if nxt.id is null then return json_build_object('error','no_more'); end if;
 update quiz_sessions set current_question_id=nxt.id, reveal=false,
  current_deadline=now()+ (nxt.timer_seconds || ' seconds')::interval, status='live'
 where id=p_session;
 return json_build_object('ok',true);
end $$;

create or replace function public.host_prev(p_session uuid, p_token text)
returns json language plpgsql security definer set search_path=public as $$
declare s quiz_sessions; prv quiz_questions;
begin
 select * into s from quiz_sessions where id=p_session;
 if not found or (coalesce(s.host_token,'')='' or s.host_token<>coalesce(p_token,'')) and (coalesce(s.host_token_2,'')='' or s.host_token_2<>coalesce(p_token,'')) then
  return json_build_object('error','forbidden');
 end if;
 if s.current_question_id is null then return json_build_object('error','no_prev'); end if;
 select * into prv from quiz_questions where session_id=p_session
   and sort_order < (select sort_order from quiz_questions where id=s.current_question_id)
 order by sort_order desc limit 1;
 if prv.id is null then return json_build_object('error','no_prev'); end if;
 update quiz_sessions set current_question_id=prv.id, reveal=false,
  current_deadline=now()+ (prv.timer_seconds || ' seconds')::interval
 where id=p_session;
 return json_build_object('ok',true);
end $$;

create or replace function public.host_reveal(p_session uuid, p_token text)
returns json language plpgsql security definer set search_path=public as $$
declare s quiz_sessions;
begin
 select * into s from quiz_sessions where id=p_session;
 if not found or (coalesce(s.host_token,'')='' or s.host_token<>coalesce(p_token,'')) and (coalesce(s.host_token_2,'')='' or s.host_token_2<>coalesce(p_token,'')) then
  return json_build_object('error','forbidden');
 end if;
 update quiz_sessions set reveal=true where id=p_session;
 return json_build_object('ok',true);
end $$;

create or replace function public.host_end(p_session uuid, p_token text)
returns json language plpgsql security definer set search_path=public as $$
declare s quiz_sessions;
begin
 select * into s from quiz_sessions where id=p_session;
 if not found or (coalesce(s.host_token,'')='' or s.host_token<>coalesce(p_token,'')) and (coalesce(s.host_token_2,'')='' or s.host_token_2<>coalesce(p_token,'')) then
  return json_build_object('error','forbidden');
 end if;
 update quiz_sessions set status='ended', reveal=true where id=p_session;
 return json_build_object('ok',true);
end $$;

grant execute on function public.host_get_state(uuid,text) to anon, authenticated;
grant execute on function public.host_save_question(uuid,text,uuid,text,jsonb,text,int,text,text) to anon, authenticated;
grant execute on function public.host_next(uuid,text) to anon, authenticated;
grant execute on function public.host_prev(uuid,text) to anon, authenticated;
grant execute on function public.host_reveal(uuid,text) to anon, authenticated;
grant execute on function public.host_end(uuid,text) to anon, authenticated;
