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
 created_at timestamptz default now());

-- run once on an existing database that was created before these columns existed:
-- alter table public.quiz_sessions
--   add column if not exists header_image_url text default '',
--   add column if not exists footer_image_url text default '',
--   add column if not exists theme_color text default '#E8631E',
--   add column if not exists sound_url text default '';

create table if not exists public.quiz_questions(
 id uuid primary key default gen_random_uuid(),
 session_id uuid not null references public.quiz_sessions(id) on delete cascade,
 sort_order int not null default 0,
 text text not null default '',
 image_url text default '',
 qtype text not null default 'mcq' check (qtype in ('mcq','truefalse','open')),
 options jsonb not null default '[]'::jsonb,
 correct_option_id text,
 timer_seconds int not null default 20,
 reveal_mode text not null default 'show_result' check (reveal_mode in ('show_result','auto_next')),
 created_at timestamptz default now());
create index if not exists quiz_q_session_idx on public.quiz_questions(session_id, sort_order);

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
 created_at timestamptz default now(),
 unique(session_id, device_token));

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

create policy "quiz sessions public read" on public.quiz_sessions for select using (status in ('live','ended') or auth.role()='authenticated');
create policy "quiz sessions admin all" on public.quiz_sessions for all to authenticated using (true) with check (true);
create policy "quiz questions admin all" on public.quiz_questions for all to authenticated using (true) with check (true);
create policy "quiz participants admin all" on public.quiz_participants for all to authenticated using (true) with check (true);
create policy "quiz answers admin all" on public.quiz_answers for all to authenticated using (true) with check (true);

-- ---------- public RPCs (security definer; anon never gets direct table access) ----------

create or replace function public.register_quiz_participant(p_session uuid, p_device text, p_data jsonb)
returns json language plpgsql security definer set search_path=public as $$
declare s quiz_sessions; f jsonb; existing quiz_participants; pid uuid;
 nm text; ph text; sp text; em text; ex jsonb := '{}'::jsonb; k text; v text; req boolean; fld jsonb;
begin
 select * into s from quiz_sessions where id=p_session;
 if not found then return json_build_object('error','not_found'); end if;
 if s.status='ended' then return json_build_object('error','ended'); end if;
 if coalesce(trim(p_device),'')='' then return json_build_object('error','invalid_device'); end if;

 select * into existing from quiz_participants where session_id=p_session and device_token=p_device;
 if found then
  return json_build_object('id',existing.id,'name',existing.name,'already',true);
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

 insert into quiz_participants(session_id,device_token,name,phone,specialty,email,extra)
 values (p_session, p_device, trim(nm), trim(ph), trim(sp), trim(em), ex)
 returning id into pid;
 return json_build_object('id',pid,'name',nm,'already',false);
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
    'id', q.id, 'text', q.text, 'image_url', q.image_url, 'qtype', q.qtype,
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

 if q.qtype='open' then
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

grant execute on function public.register_quiz_participant(uuid,text,jsonb) to anon, authenticated;
grant execute on function public.get_quiz_public_state(uuid,text) to anon, authenticated;
grant execute on function public.submit_quiz_answer(uuid,text,uuid,text,text,int) to anon, authenticated;
