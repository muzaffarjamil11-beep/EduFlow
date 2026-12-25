-- EduFlow database. Run the whole file once in Supabase: SQL Editor > New query > paste > Run.
-- Running it again is safe: it updates rules and functions and keeps all data.
--
-- How schools are kept apart
--   * Every row carries school_id. It is set by the database from the signed-in user, never by the app.
--   * Row Level Security is on for every table. A user reads and writes only rows of the own school,
--     and inside the school only what the role allows (admin, accountant, teacher, parent).
--   * The plan of a school and its limits are kept here too: only the owner of EduFlow can change a plan.
--   * Passwords live in Supabase Auth, hashed. No table here holds a password.

begin;
create schema if not exists app;
revoke all on schema app from public;
grant usage on schema app to authenticated, service_role;

create table if not exists public.schools (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  created_at timestamptz not null default now()
);
create table if not exists public.members (
  id uuid primary key references auth.users(id) on delete cascade,
  school_id uuid not null references public.schools(id) on delete cascade,
  uid text not null, role text not null check (role in ('principal','accountant','teacher','parent')),
  ref text not null default '', name text not null default '', username text not null,
  email text not null default '', phone text not null default '',
  login_email text not null unique,
  active boolean not null default true, must boolean not null default true,
  created date not null default current_date, last timestamptz,
  updated_at timestamptz not null default clock_timestamp(),
  unique (school_id, uid), unique (school_id, username)
);
create table if not exists public.records (
  school_id uuid not null references public.schools(id) on delete cascade,
  kind text not null, id text collate "C" not null, -- plain byte order, so dates compare the same on every server
  sid text, cid text, sub text,
  data jsonb, rev int not null default 1, deleted boolean not null default false,
  n bigint generated always as identity,
  created_by uuid, updated_at timestamptz not null default clock_timestamp(),
  primary key (school_id, kind, id)
);
create index if not exists records_changed on public.records (school_id, updated_at);

alter table public.schools add column if not exists active boolean not null default true;
-- Plan payments the schools report. The owner of EduFlow checks the money and approves.
create table if not exists public.plan_requests (
  id bigint generated always as identity primary key,
  school_id uuid not null references public.schools(id) on delete cascade,
  plan text not null, months int not null, amount int not null, method text not null, ref text not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')), note text not null default '',
  created_at timestamptz not null default now(), decided_at timestamptz
);
create table if not exists app.owners (id uuid primary key references auth.users(id) on delete cascade);
create table if not exists app.settings (one boolean primary key default true check (one), data jsonb not null default '{}');
insert into app.settings default values on conflict do nothing;
alter table public.plan_requests enable row level security;
alter table app.owners enable row level security;
alter table app.settings enable row level security;
revoke all on public.plan_requests from anon, authenticated, public;
revoke all on app.owners, app.settings from anon, authenticated, public;
grant all on public.plan_requests to service_role;

alter table public.schools enable row level security;
alter table public.members enable row level security;
alter table public.records enable row level security;
revoke all on public.schools, public.members, public.records from anon, authenticated, public;
grant select, insert, update on public.records to authenticated;
grant all on public.schools, public.members, public.records to service_role;

-- ---------- who is asking ----------
-- a school the owner switched off: every login of it stops working
create or replace function app.on(p_school uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.schools s where s.id = p_school and s.active) $$;
create or replace function app.me() returns public.members language sql stable security definer set search_path = '' as
$$ select m from public.members m where m.id = auth.uid() and m.active and app.on(m.school_id) $$;
create or replace function app.my_school() returns uuid language sql stable security definer set search_path = '' as
$$ select m.school_id from public.members m where m.id = auth.uid() and m.active and app.on(m.school_id) $$;
create or replace function app.my_role() returns text language sql stable security definer set search_path = '' as
$$ select m.role from public.members m where m.id = auth.uid() and m.active and app.on(m.school_id) $$;
create or replace function app.my_ref() returns text language sql stable security definer set search_path = '' as
$$ select m.ref from public.members m where m.id = auth.uid() and m.active and app.on(m.school_id) $$;
-- class a teacher is incharge of
create or replace function app.my_class() returns text language sql stable security definer set search_path = '' as
$$ select r.id from public.records r where r.school_id = (select app.my_school()) and (select app.my_role()) = 'teacher' and r.kind = 'classes' and not r.deleted and r.data->>'teacher' = (select app.my_ref()) limit 1 $$;
-- "class|subject" pairs a teacher teaches
create or replace function app.my_assign() returns text[] language sql stable security definer set search_path = '' as
$$ select coalesce(array_agg((a->>'cid') || '|' || (a->>'sub')), '{}') from public.records r, jsonb_array_elements(coalesce(r.data->'assign', '[]')) a
   where r.school_id = app.my_school() and app.my_role() = 'teacher' and r.kind = 'teachers' and r.id = app.my_ref() and not r.deleted $$;
-- children of a parent: the linked child and active brothers and sisters with the same guardian phone
create or replace function app.my_kids() returns text[] language sql stable security definer set search_path = '' as
$$ with b as (select r.id, i.data->>'phone' as phone from public.records r left join public.records i on i.school_id = r.school_id and i.kind = 'studentInfo' and i.id = r.id and not i.deleted
     where r.school_id = (select app.my_school()) and (select app.my_role()) = 'parent' and r.kind = 'students' and r.id = app.my_ref() and not r.deleted and r.data->>'status' = 'Active')
   select coalesce(array_agg(distinct x.id), '{}') from (
     select id from b
     union all
     select s.id from b join public.records i on i.school_id = (select app.my_school()) and i.kind = 'studentInfo' and not i.deleted and i.data->>'phone' = b.phone and coalesce(b.phone, '') <> ''
       join public.records s on s.school_id = i.school_id and s.kind = 'students' and s.id = i.id and not s.deleted and s.data->>'status' = 'Active') x $$;
-- classes a teacher or parent has to do with
create or replace function app.my_classes() returns text[] language sql stable security definer set search_path = '' as
$$ select coalesce(array_agg(distinct c), '{}') from (
     select app.my_class() c union all select split_part(a, '|', 1) from unnest(app.my_assign()) a
     union all select r.cid from public.records r where r.school_id = (select app.my_school()) and r.kind = 'students' and r.id = any((select app.my_kids())::text[])) x where c is not null $$;
create or replace function app.sids_of(p_classes text[]) returns text[] language sql stable security definer set search_path = '' as
$$ select coalesce(array_agg(r.id), '{}') from public.records r where r.school_id = (select app.my_school()) and (select app.my_role()) = 'teacher' and r.kind = 'students' and not r.deleted and r.cid = any(p_classes) and r.cid = any((select app.my_classes())::text[]) $$;
create or replace function app.can_mark(p_sid text, p_sub text) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.records r where r.school_id = app.my_school() and r.kind = 'students' and r.id = p_sid and not r.deleted and (r.cid || '|' || p_sub) = any(app.my_assign())) $$;

-- ---------- the database fills these columns itself, so the app cannot fake them ----------
create or replace function app.fill() returns trigger language plpgsql security definer set search_path = '' as $$
declare v_school uuid := app.my_school();
begin
  if tg_op = 'UPDATE' and current_setting('app.moving', true) = '1' then return new; end if;
  if auth.uid() is not null then
    if v_school is null then raise exception 'NOT_ALLOWED' using errcode = '42501'; end if;
    new.school_id := v_school;
    new.created_by := case when tg_op = 'INSERT' then auth.uid() else old.created_by end;
  end if;
  if tg_op = 'UPDATE' then new.kind := old.kind; new.id := old.id; end if;
  new.updated_at := clock_timestamp();
  if new.data is not null then
    new.sid := case when new.kind in ('students','studentInfo','studentDocs') then new.id
      when new.kind in ('vouchers','payments') then new.data->>'sid'
      when new.kind in ('attendance','marks','diaryDone') then split_part(new.id, '|', 2) end;
    new.cid := case when new.kind = 'students' then new.data->>'classId' when new.kind in ('classes','timetable') then new.id
      when new.kind in ('attSub','diary','syllabus') then split_part(new.id, '|', 2)
      when new.kind = 'exams' then new.data->'scope'->>'cid' when new.kind = 'markLog' then new.data->>'cid' when new.kind = 'notices' then new.data->>'audience' end;
    new.sub := case when new.kind in ('marks','syllabus') then substr(new.id, length(split_part(new.id, '|', 1)) + length(split_part(new.id, '|', 2)) + 3)
      when new.kind = 'exams' then new.data->'scope'->>'sub' when new.kind = 'markLog' then new.data->>'sub' end;
  end if;
  return new;
end $$;
drop trigger if exists fill on public.records;
create trigger fill before insert or update on public.records for each row execute function app.fill();

-- ---------- plans ----------
create or replace function app.today() returns date language sql stable set search_path = '' as $$ select (now() at time zone 'Asia/Karachi')::date $$;
-- 'full' (trial or Premium), 'standard', or 'none' when the trial or the paid time is over. A paid plan has 3 extra days.
create or replace function app.plan_level(p_school uuid) returns text language sql stable security definer set search_path = '' as $$
  select coalesce((select case when r.data->>'status' = 'Trial' then case when (r.data->>'trialEnds')::date > app.today() then 'full' else 'none' end
      when coalesce(r.data->>'paidUntil', '') = '' or (r.data->>'paidUntil')::date + 3 < app.today() then 'none'
      when r.data->>'name' = 'Premium' then 'full' else 'standard' end
    from public.records r where r.school_id = p_school and r.kind = 'conf' and r.id = 'plan'), 'none') $$;
-- Standard: 300 active students, 20 teachers, 1 accountant (the same numbers as in src/lib/plans.ts).
create or replace function app.limits() returns trigger language plpgsql security definer set search_path = '' as $$
declare v_level text; v_is boolean; v_was boolean := false;
begin
  if auth.uid() is null or current_setting('app.moving', true) = '1' then return new; end if;
  v_level := app.plan_level(new.school_id);
  if v_level = 'none' then raise exception 'EXPIRED'; end if;
  if v_level = 'full' or new.kind not in ('students','teachers') then return new; end if;
  v_is := not new.deleted and (new.kind = 'teachers' or new.data->>'status' = 'Active');
  if tg_op = 'UPDATE' then v_was := not old.deleted and (old.kind = 'teachers' or old.data->>'status' = 'Active'); end if;
  if v_is and not v_was then
    perform pg_advisory_xact_lock(hashtext(new.school_id::text));
    if (select count(*) from public.records r where r.school_id = new.school_id and r.kind = new.kind and not r.deleted and (r.kind = 'teachers' or r.data->>'status' = 'Active')) >= (case new.kind when 'students' then 300 else 20 end) then raise exception 'LIMIT %', new.kind; end if;
  end if;
  return new;
end $$;
drop trigger if exists limits on public.records; -- runs after "fill", triggers go in name order
create trigger limits before insert or update on public.records for each row execute function app.limits();
create or replace function app.member_limit() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.role = 'accountant' and new.active and (tg_op = 'INSERT' or not old.active) and app.plan_level(new.school_id) = 'standard'
    and exists (select 1 from public.members m where m.school_id = new.school_id and m.role = 'accountant' and m.active and m.id <> new.id) then raise exception 'LIMIT accountants'; end if;
  return new;
end $$;
drop trigger if exists member_limit on public.members;
create trigger member_limit before insert or update on public.members for each row execute function app.member_limit();

-- ---------- rules: reading ----------
drop policy if exists read_own_school on public.records;
create policy read_own_school on public.records for select to authenticated using (
  school_id = (select app.my_school()) and case (select app.my_role())
    when 'principal' then true
    when 'accountant' then kind in ('students','studentInfo','classes','teachers','teacherPay','tAttendance','vouchers','payments','payroll','expenses','notices','messages','activity','conf','timetable')
    when 'teacher' then case
      when kind in ('classes','teachers','timetable','conf','questions') then true
      when kind = 'exams' then cid is null or cid = any((select app.my_classes())::text[])
      when kind = 'notices' then cid in ('ALL','STAFF') or cid = any((select app.my_classes())::text[])
      when kind in ('students','syllabus') then cid = any((select app.my_classes())::text[])
      when kind = 'marks' then sid = any((select app.sids_of(app.my_classes()))::text[])
      when kind in ('studentInfo','studentDocs','attendance','diaryDone') then sid = any((select app.sids_of(array[app.my_class()]))::text[])
      when kind in ('attSub','diary') then cid = (select app.my_class())
      when kind = 'markLog' then cid = (select app.my_class()) or data->>'tid' = (select app.my_ref())
      when kind = 'teacherPay' then id = (select app.my_ref())
      when kind = 'tAttendance' then split_part(id, '|', 2) = (select app.my_ref())
      when kind = 'papers' then created_by = (select auth.uid())
      else false end
    when 'parent' then case
      when kind = 'teachers' then true
      when kind = 'conf' then id <> 'templates'
      when kind in ('students','studentInfo','attendance','marks','diaryDone','vouchers','payments') then sid = any((select app.my_kids())::text[])
      when kind in ('classes','timetable','diary','syllabus') then cid = any((select app.my_classes())::text[])
      when kind = 'exams' then cid is null or cid = any((select app.my_classes())::text[])
      when kind = 'notices' then cid = 'ALL' or cid = any((select app.my_classes())::text[])
      else false end
    else false end);

-- ---------- rules: writing ----------
create or replace function app.can_write(p_kind text, p_id text, p_sid text, p_cid text, p_sub text, p_data jsonb, p_new boolean) returns boolean
language sql stable security definer set search_path = '' as $$
  select case app.my_role()
    when 'principal' then not (p_kind = 'conf' and p_id = 'plan') -- the plan is changed only by the owner of EduFlow
    when 'accountant' then p_kind in ('vouchers','payments','payroll','expenses','teacherPay','notices','messages','activity') or (p_kind = 'conf' and p_id in ('school','feeHeads') and not p_new) or (p_kind = 'classes' and not p_new)
    when 'teacher' then case
      when p_kind in ('activity','messages','papers','questions') then p_new
      when p_kind = 'attendance' then p_sid = any(app.sids_of(array[app.my_class()]))
      when p_kind in ('attSub','diary') then p_cid = app.my_class()
      when p_kind = 'marks' then app.can_mark(p_sid, p_sub)
      when p_kind = 'exams' then p_sub is not null and (p_cid || '|' || p_sub) = any(app.my_assign())
      when p_kind = 'markLog' then (p_cid || '|' || p_sub) = any(app.my_assign()) and p_data->>'tid' = app.my_ref()
      when p_kind = 'syllabus' then p_cid = app.my_class() or (p_cid || '|' || p_sub) = any(app.my_assign())
      when p_kind = 'students' then p_new and p_cid = app.my_class()
      when p_kind = 'studentInfo' then p_new and p_sid = any(app.sids_of(array[app.my_class()])) and coalesce(p_data->>'concession', '0') = '0'
      when p_kind = 'studentDocs' then p_sid = any(app.sids_of(array[app.my_class()]))
      else false end
    when 'parent' then case when p_kind = 'activity' then p_new when p_kind = 'diaryDone' then p_sid = any(app.my_kids()) else false end
    else false end $$;
drop policy if exists add_own_school on public.records;
create policy add_own_school on public.records for insert to authenticated with check (school_id = (select app.my_school()) and app.can_write(kind, id, sid, cid, sub, data, true));
drop policy if exists change_own_school on public.records;
create policy change_own_school on public.records for update to authenticated
  using (school_id = (select app.my_school()) and app.can_write(kind, id, sid, cid, sub, data, false))
  with check (school_id = (select app.my_school()) and app.can_write(kind, id, sid, cid, sub, data, false));

-- ---------- functions the app calls ----------
-- Before sign-in: school name and the internal login address. An unknown username gets a made-up address, so nobody can test which usernames exist.
create or replace function public.login_info(p_code text, p_user text default '') returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('name', c.data->>'name', 'city', c.data->>'city', 'theme', c.data->>'theme',
    'login', coalesce((select m.login_email from public.members m where m.school_id = s.id and p_user <> '' and (m.username = lower(p_user) or (m.role in ('principal','accountant') and m.email <> '' and m.email = lower(p_user))) limit 1), md5(s.id::text || lower(p_user)) || '@eduflow.invalid'))
  from public.schools s join public.records c on c.school_id = s.id and c.kind = 'conf' and c.id = 'school' where s.code = upper(p_code) $$;

create or replace function app.member_json(m public.members) returns jsonb language sql stable set search_path = '' as
$$ select jsonb_build_object('id', m.uid, 'role', m.role, 'ref', m.ref, 'name', m.name, 'username', m.username, 'email', m.email, 'phone', m.phone, 'active', m.active, 'must', m.must, 'created', m.created, 'last', m.last) $$;
create or replace function app.members_list() returns jsonb language sql stable security definer set search_path = '' as
$$ select coalesce(jsonb_agg(app.member_json(m) order by m.created, m.updated_at), '[]') from public.members m where m.school_id = (select app.my_school()) and ((select app.my_role()) = 'principal' or m.id = auth.uid()) $$;
-- Class average and position need the marks of classmates: parents get them without names or roll numbers.
create or replace function app.classmates() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_array(x.cid, x.m) order by random()), '[]') from (
    select s.cid, jsonb_agg(jsonb_build_array(split_part(k.id, '|', 1), k.sub, k.data)) m from public.records s
      join public.records k on k.school_id = s.school_id and k.kind = 'marks' and k.sid = s.id and not k.deleted
    where s.school_id = (select app.my_school()) and (select app.my_role()) = 'parent' and s.kind = 'students' and not s.deleted and s.data->>'status' = 'Active'
      and s.cid = any((select app.my_classes())::text[]) and not s.id = any((select app.my_kids())::text[]) group by s.id, s.cid) x $$;

-- Everything the signed-in user may see, or only what changed since the last call. Attendance starts at p_from.
create or replace function public.pull(p_from text, p_since timestamptz default null) returns jsonb language plpgsql stable security invoker set search_path = '' as $$
declare v_now timestamptz := clock_timestamp(); v_rows jsonb;
begin
  if app.my_school() is null then return jsonb_build_object('off', true); end if;
  select coalesce(jsonb_agg(jsonb_build_array(r.kind, r.id, r.rev, case when r.deleted then null else r.data end) order by r.n), '[]') into v_rows from public.records r
    where r.school_id = (select app.my_school()) and (p_since is not null or not r.deleted) and (p_since is null or r.updated_at > p_since - interval '20 seconds')
      and (r.kind not in ('attendance','attSub') or r.id >= p_from);
  return jsonb_build_object('now', v_now, 'school', app.my_school(), 'me', app.my_uid(), 'members', app.members_list(), 'rows', v_rows, 'mates', case when p_since is null and app.my_role() = 'parent' then app.classmates() end);
end $$;
create or replace function app.my_uid() returns text language sql stable security definer set search_path = '' as $$ select m.uid from public.members m where m.id = auth.uid() $$;
-- Attendance of one older day.
create or replace function public.pull_day(p_day text) returns jsonb language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_array(r.kind, r.id, r.rev, r.data)), '[]') from public.records r
  where r.school_id = (select app.my_school()) and r.kind in ('attendance','tAttendance','attSub') and not r.deleted and r.id >= p_day || '|' and r.id < p_day || '}' $$;

create or replace function app.tidy() returns void language sql security definer set search_path = '' as $$
  delete from public.records r using (select kind, id, row_number() over (partition by kind order by n desc) k from public.records
    where school_id = (select app.my_school()) and kind in ('activity','messages','markLog','papers')) x
  where r.school_id = (select app.my_school()) and r.kind = x.kind and r.id = x.id and x.k > case x.kind when 'messages' then 300 when 'activity' then 100 else 200 end;
  delete from public.records where school_id = app.my_school() and deleted and updated_at < now() - interval '30 days' $$;

-- Saves a list of changes in one go: [kind, id, known revision or null when new, data or null to delete].
-- If somebody else changed the same record first, nothing is saved and the app loads the newest data.
drop function if exists public.push(jsonb);
create function public.push(p_changes jsonb) returns jsonb language plpgsql security invoker set search_path = '' as $$
-- returns the new revision of every change, in the same order
declare c jsonb; k text; i text; d jsonb; v_rev int; v_new int; v_out jsonb := '[]'; v_school uuid := app.my_school();
begin
  if v_school is null then raise exception 'NOT_ALLOWED' using errcode = '42501'; end if;
  for c in select x.value from jsonb_array_elements(p_changes) with ordinality x(value, o) order by x.o loop
    v_new := null; k := c->>0; i := c->>1; v_rev := (c->>2)::int; d := nullif(c->3, 'null'::jsonb);
    if k is null or i is null or length(i) > 200 or length(d::text) > 60000 then raise exception 'BAD_CHANGE'; end if;
    if v_rev is null then
      begin
        insert into public.records (school_id, kind, id, data, created_by) values (v_school, k, i, d, auth.uid());
        v_new := 1;
      exception when unique_violation then
        update public.records r set data = d, rev = r.rev + 1, deleted = false where r.school_id = v_school and r.kind = k and r.id = i and r.deleted returning r.rev into v_new;
        if not found then select r.rev into v_new from public.records r where r.school_id = v_school and r.kind = k and r.id = i and r.data = d; end if;
        if v_new is null then raise exception 'CONFLICT %', k; end if;
      end;
    else
      update public.records r set data = coalesce(d, r.data), rev = r.rev + 1, deleted = d is null where r.school_id = v_school and r.kind = k and r.id = i and r.rev = v_rev and not r.deleted returning r.rev into v_new;
      if not found then select r.rev into v_new from public.records r where r.school_id = v_school and r.kind = k and r.id = i and ((d is null and r.deleted) or (r.data = d and not r.deleted)); end if;
      if v_new is null then raise exception 'CONFLICT %', k; end if;
    end if;
    v_out := v_out || to_jsonb(v_new);
  end loop;
  if random() < 0.03 then perform app.tidy(); end if;
  return v_out;
end $$;

create or replace function public.seen() returns void language sql security definer set search_path = '' as $$ update public.members set last = now() where id = auth.uid() $$;

-- Admin only: change a login (name, on/off, username, linked person).
create or replace function public.member_update(p_uid text, p jsonb) returns void language plpgsql security definer set search_path = '' as $$
begin
  if app.my_role() is distinct from 'principal' then raise exception 'NOT_ALLOWED' using errcode = '42501'; end if;
  update public.members m set name = coalesce(p->>'name', name), ref = coalesce(p->>'ref', ref), username = lower(coalesce(p->>'username', username)), phone = coalesce(p->>'phone', phone), email = lower(coalesce(p->>'email', email)),
    active = case when m.id = auth.uid() then true else coalesce((p->>'active')::boolean, active) end, updated_at = clock_timestamp()
  where m.school_id = app.my_school() and m.uid = p_uid;
end $$;

-- Admin only: new class and roll number for many students, with every linked record of any age. [[old roll, new roll], ...]
create or replace function public.promote_students(p_to text, p_pairs jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare x jsonb; o text; t text; v uuid := app.my_school();
begin
  if app.my_role() is distinct from 'principal' then raise exception 'NOT_ALLOWED' using errcode = '42501'; end if;
  if not exists (select 1 from public.records where school_id = v and kind = 'classes' and id = p_to and not deleted) then raise exception 'BAD_CHANGE'; end if;
  perform set_config('app.moving', '1', true);
  for x in select value from jsonb_array_elements(p_pairs) loop
    o := x->>0; t := x->>1;
    if exists (select 1 from public.records where school_id = v and kind = 'students' and id = t and not deleted) then raise exception 'CONFLICT students'; end if;
    delete from public.records where school_id = v and deleted and (sid = t);
    update public.records r set sid = t, rev = rev + 1, updated_at = clock_timestamp(),
      id = case when kind in ('students','studentInfo','studentDocs') then t when kind in ('attendance','diaryDone') then split_part(id, '|', 1) || '|' || t when kind = 'marks' then split_part(id, '|', 1) || '|' || t || '|' || sub else id end,
      cid = case when kind = 'students' then p_to else cid end,
      data = case when kind = 'students' then data || jsonb_build_object('id', t, 'classId', p_to) when kind in ('vouchers','payments') then data || jsonb_build_object('sid', t) else data end
    where school_id = v and sid = o and not deleted;
    update public.members set ref = t, username = case when username = o and not exists (select 1 from public.members m2 where m2.school_id = v and m2.username = t) then t else username end where school_id = v and role = 'parent' and ref = o;
  end loop;
  perform set_config('app.moving', '', true);
end $$;

-- ---------- plan payments ----------
create or replace function app.price(p_plan text, p_months int) returns int language sql immutable set search_path = '' as
$$ select case p_plan when 'Standard' then 2000 when 'Premium' then 3000 end * case p_months when 1 then 1 when 12 then 10 end $$;
-- Shown to everybody: where to pay and how to reach EduFlow.
create or replace function public.app_info() returns jsonb language sql stable security definer set search_path = '' as $$ select data from app.settings $$;
-- The admin reports a payment. A newer report replaces the one still waiting.
create or replace function public.plan_request(p jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare v uuid := app.my_school(); v_amount int := app.price(p->>'plan', (p->>'months')::int);
begin
  if app.my_role() is distinct from 'principal' then raise exception 'NOT_ALLOWED' using errcode = '42501'; end if;
  if v_amount is null or length(trim(coalesce(p->>'ref', ''))) not between 4 and 60 or length(coalesce(p->>'method', '')) not between 2 and 30 then raise exception 'BAD_CHANGE'; end if;
  if (select count(*) from public.plan_requests where school_id = v and created_at > now() - interval '1 day') >= 10 then raise exception 'BUSY'; end if;
  update public.plan_requests set status = 'rejected', note = 'Replaced by a newer report', decided_at = now() where school_id = v and status = 'pending';
  insert into public.plan_requests (school_id, plan, months, amount, method, ref) values (v, p->>'plan', (p->>'months')::int, v_amount, p->>'method', trim(p->>'ref'));
end $$;
create or replace function app.request_json(q public.plan_requests) returns jsonb language sql stable set search_path = '' as
$$ select jsonb_build_object('id', q.id, 'school', q.school_id, 'plan', q.plan, 'months', q.months, 'amount', q.amount, 'method', q.method, 'ref', q.ref, 'status', q.status, 'note', q.note, 'at', q.created_at) $$;
create or replace function public.my_requests() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(app.request_json(q) order by q.id desc), '[]') from (select * from public.plan_requests where school_id = app.my_school() and app.my_role() = 'principal' order by id desc limit 5) q $$;

-- ---------- the owner of EduFlow (/owner) ----------
create or replace function app.is_owner() returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from app.owners where id = auth.uid()) $$;
create or replace function app.need_owner() returns void language plpgsql stable security definer set search_path = '' as
$$ begin if not app.is_owner() then raise exception 'NOT_ALLOWED' using errcode = '42501'; end if; end $$;
-- Run by hand in the SQL Editor: select app.make_owner('you@example.com');
create or replace function app.make_owner(p_email text) returns text language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  select id into v from auth.users where lower(email) = lower(trim(p_email));
  if v is null then return 'No user with this email. First add it in Authentication > Users > Add user.'; end if;
  if exists (select 1 from public.members where id = v) then return 'This is a school login. Use another email.'; end if;
  insert into app.owners (id) values (v) on conflict do nothing;
  return 'Done. Sign in at /owner with this email.';
end $$;
create or replace function public.owner_data() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.need_owner();
  return jsonb_build_object('settings', (select data from app.settings), 'db', pg_database_size(current_database()),
    'files', (select coalesce(sum((d->>'size')::bigint), 0) from public.records r, jsonb_array_elements(r.data->'docs') d where r.kind = 'studentDocs' and not r.deleted),
    'requests', (select coalesce(jsonb_agg(app.request_json(q) order by q.id desc), '[]') from (select * from public.plan_requests order by (status = 'pending') desc, id desc limit 100) q),
    'schools', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'code', s.code, 'active', s.active, 'created', s.created_at,
        'name', c.data->>'name', 'city', c.data->>'city', 'phone', c.data->>'phone', 'plan', l.data, 'level', app.plan_level(s.id),
        'admin', a.name, 'username', a.username, 'email', a.email, 'last', (select max(m.last) from public.members m where m.school_id = s.id),
        'students', (select count(*) from public.records r where r.school_id = s.id and r.kind = 'students' and not r.deleted and r.data->>'status' = 'Active'),
        'teachers', (select count(*) from public.records r where r.school_id = s.id and r.kind = 'teachers' and not r.deleted)) order by s.created_at desc), '[]')
      from public.schools s left join public.records c on c.school_id = s.id and c.kind = 'conf' and c.id = 'school' left join public.records l on l.school_id = s.id and l.kind = 'conf' and l.id = 'plan'
        left join lateral (select * from public.members m where m.school_id = s.id and m.role = 'principal' order by m.created, m.uid limit 1) a on true));
end $$;
create or replace function app.set_plan(p_school uuid, p_data jsonb) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform set_config('app.moving', '1', true);
  update public.records set data = data || p_data, rev = rev + 1, updated_at = clock_timestamp() where school_id = p_school and kind = 'conf' and id = 'plan';
  perform set_config('app.moving', '', true);
end $$;
-- Approve: the paid time starts today, or after the time that is already paid.
create or replace function public.owner_decide(p_id bigint, p_ok boolean, p_note text default '') returns void language plpgsql security definer set search_path = '' as $$
declare q public.plan_requests; v_from date;
begin
  perform app.need_owner();
  update public.plan_requests set status = case when p_ok then 'approved' else 'rejected' end, note = left(coalesce(p_note, ''), 200), decided_at = now() where id = p_id and status = 'pending' returning * into q;
  if q.id is null then raise exception 'BAD_CHANGE'; end if;
  if p_ok then
    select greatest(app.today(), (nullif(data->>'paidUntil', ''))::date) into v_from from public.records where school_id = q.school_id and kind = 'conf' and id = 'plan';
    perform app.set_plan(q.school_id, jsonb_build_object('name', q.plan, 'status', 'Active', 'paidUntil', to_char(v_from + make_interval(months => q.months), 'YYYY-MM-DD')));
  end if;
end $$;
-- Change a school by hand: {plan, until} for a paid plan, {trial} for a longer trial, {active} to switch the school on or off.
create or replace function public.owner_school(p_school uuid, p jsonb) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app.need_owner();
  if p ? 'active' then update public.schools set active = (p->>'active')::boolean where id = p_school; end if;
  if p ? 'trial' then perform app.set_plan(p_school, jsonb_build_object('name', 'Standard', 'status', 'Trial', 'trialEnds', to_char((p->>'trial')::date, 'YYYY-MM-DD'))); end if;
  if p ? 'plan' then
    if p->>'plan' not in ('Standard','Premium') then raise exception 'BAD_CHANGE'; end if;
    perform app.set_plan(p_school, jsonb_build_object('name', p->>'plan', 'status', 'Active', 'paidUntil', to_char((p->>'until')::date, 'YYYY-MM-DD')));
  end if;
end $$;
create or replace function public.owner_settings(p jsonb) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app.need_owner();
  if jsonb_typeof(p) <> 'object' or length(p::text) > 3000 then raise exception 'BAD_CHANGE'; end if;
  update app.settings set data = p;
end $$;
-- Plans that were switched on before payments existed count as a trial.
update public.records set data = data || '{"status":"Trial"}', rev = rev + 1, updated_at = clock_timestamp() where kind = 'conf' and id = 'plan' and data->>'status' = 'Active' and coalesce(data->>'paidUntil', '') = '';

-- ---------- only for the EduFlow server (it holds the secret key) ----------
create or replace function public.srv_register(p_code text, p_user uuid, p_login text, p_admin jsonb, p_rows jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  if (select count(*) from public.schools where created_at > now() - interval '1 hour') >= 40 then raise exception 'BUSY'; end if;
  insert into public.schools (code) values (upper(p_code)) returning id into v;
  insert into public.members (id, school_id, uid, role, name, username, email, login_email, must) values (p_user, v, 'U1', 'principal', p_admin->>'name', lower(p_admin->>'username'), lower(coalesce(p_admin->>'email', '')), p_login, false);
  insert into public.records (school_id, kind, id, data, created_by) select v, x.value->>0, x.value->>1, case when x.value->>1 = 'school' and x.value->>0 = 'conf' then (x.value->3) || jsonb_build_object('code', upper(p_code)) else x.value->3 end, p_user from jsonb_array_elements(p_rows) with ordinality x(value, o)
    where x.value->>0 in ('conf','classes','timetable') order by x.o;
  update public.records set data = jsonb_build_object('name', 'Standard', 'status', 'Trial', 'trialEnds', to_char(now() + interval '7 days', 'YYYY-MM-DD')) where school_id = v and kind = 'conf' and id = 'plan';
end $$;
-- May this person make this login? Admin: any staff or parent. Class incharge: parents of the own class.
create or replace function public.srv_can_add(p_actor uuid, p_role text, p_ref text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.members a where a.id = p_actor and a.active and app.on(a.school_id) and ((a.role = 'principal' and p_role in ('accountant','teacher','parent'))
    or (a.role = 'teacher' and p_role = 'parent' and exists (select 1 from public.records s join public.records c on c.school_id = s.school_id and c.kind = 'classes' and c.id = s.cid and not c.deleted
      where s.school_id = a.school_id and s.kind = 'students' and s.id = p_ref and not s.deleted and c.data->>'teacher' = a.ref)))) $$;
create or replace function public.srv_add(p_actor uuid, p_user uuid, p_login text, p jsonb) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.srv_can_add(p_actor, p->>'role', p->>'ref') then raise exception 'NOT_ALLOWED' using errcode = '42501'; end if;
  insert into public.members (id, school_id, uid, role, ref, name, username, email, phone, login_email, must)
    select p_user, a.school_id, p->>'id', p->>'role', coalesce(p->>'ref', ''), p->>'name', lower(p->>'username'), lower(coalesce(p->>'email', '')), coalesce(p->>'phone', ''), p_login, true from public.members a where a.id = p_actor;
end $$;
-- Returns the account whose password may be changed: the own one, or for the admin any login of the same school.
create or replace function public.srv_pass(p_actor uuid, p_uid text) returns uuid language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  select m.id into v from public.members a join public.members m on m.school_id = a.school_id and m.uid = p_uid where a.id = p_actor and a.active and app.on(a.school_id) and (m.id = a.id or a.role = 'principal');
  if v is null then raise exception 'NOT_ALLOWED' using errcode = '42501'; end if;
  return v;
end $$;
create or replace function public.srv_pass_done(p_actor uuid, p_user uuid) returns void language sql security definer set search_path = '' as
$$ update public.members set must = (p_actor <> p_user), active = true, updated_at = clock_timestamp() where id = p_user $$;
-- Clear all data of the admin's own school. Returns the logins and files to remove.
create or replace function public.srv_clear(p_actor uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v uuid; o jsonb;
begin
  select school_id into v from public.members where id = p_actor and active and app.on(school_id) and role = 'principal';
  if v is null then raise exception 'NOT_ALLOWED' using errcode = '42501'; end if;
  select jsonb_build_object('school', v, 'users', coalesce((select jsonb_agg(id) from public.members where school_id = v and role <> 'principal'), '[]'),
    'files', coalesce((select jsonb_agg(v::text || '/' || (d->>'id')) from public.records r, jsonb_array_elements(r.data->'docs') d where r.school_id = v and r.kind = 'studentDocs'), '[]')) into o;
  delete from public.records where school_id = v and kind not in ('conf','classes','timetable');
  delete from public.members where school_id = v and role <> 'principal';
  return o;
end $$;

-- New password for the admin of a school, asked for by the owner.
create or replace function public.srv_owner_pass(p_actor uuid, p_school uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', m.id, 'username', m.username) from public.members m where m.school_id = p_school and m.role = 'principal' and exists (select 1 from app.owners o where o.id = p_actor) order by m.created, m.uid limit 1 $$;
-- Deletes a school for good. The code must match, so a wrong click cannot do it. Returns the logins and files to remove.
create or replace function public.srv_owner_delete(p_actor uuid, p_school uuid, p_code text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare o jsonb;
begin
  if not exists (select 1 from app.owners where id = p_actor) or not exists (select 1 from public.schools where id = p_school and code = upper(trim(p_code))) then raise exception 'NOT_ALLOWED' using errcode = '42501'; end if;
  select jsonb_build_object('users', coalesce((select jsonb_agg(id) from public.members where school_id = p_school), '[]'),
    'files', coalesce((select jsonb_agg(p_school::text || '/' || (d->>'id')) from public.records r, jsonb_array_elements(r.data->'docs') d where r.school_id = p_school and r.kind = 'studentDocs'), '[]')) into o;
  delete from public.schools where id = p_school;
  return o;
end $$;

-- ---------- who may call what ----------
revoke execute on all functions in schema app from public, anon;
grant execute on all functions in schema app to authenticated, service_role;
revoke execute on function app.fill(), app.limits(), app.member_limit(), app.make_owner(text), app.set_plan(uuid, jsonb), app.plan_level(uuid) from authenticated;
revoke execute on function public.app_info(), public.plan_request(jsonb), public.my_requests(), public.owner_data(), public.owner_decide(bigint, boolean, text), public.owner_school(uuid, jsonb), public.owner_settings(jsonb), public.srv_owner_pass(uuid, uuid), public.srv_owner_delete(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.app_info() to anon, authenticated, service_role;
grant execute on function public.plan_request(jsonb), public.my_requests(), public.owner_data(), public.owner_decide(bigint, boolean, text), public.owner_school(uuid, jsonb), public.owner_settings(jsonb) to authenticated;
grant execute on function public.srv_owner_pass(uuid, uuid), public.srv_owner_delete(uuid, uuid, text) to service_role;
revoke execute on function public.login_info(text, text), public.pull(text, timestamptz), public.pull_day(text), public.push(jsonb), public.seen(), public.member_update(text, jsonb), public.promote_students(text, jsonb),
  public.srv_register(text, uuid, text, jsonb, jsonb), public.srv_can_add(uuid, text, text), public.srv_add(uuid, uuid, text, jsonb), public.srv_pass(uuid, text), public.srv_pass_done(uuid, uuid), public.srv_clear(uuid) from public, anon, authenticated;
grant execute on function public.login_info(text, text) to anon, authenticated;
grant execute on function public.pull(text, timestamptz), public.pull_day(text), public.push(jsonb), public.seen(), public.member_update(text, jsonb), public.promote_students(text, jsonb) to authenticated;
grant execute on function public.srv_register(text, uuid, text, jsonb, jsonb), public.srv_can_add(uuid, text, text), public.srv_add(uuid, uuid, text, jsonb), public.srv_pass(uuid, text), public.srv_pass_done(uuid, uuid), public.srv_clear(uuid) to service_role;

-- ---------- student documents: a private folder per school ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('student-docs', 'student-docs', false, 10485760, array['image/jpeg','image/png','image/webp','application/pdf'])
  on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
-- The admin sees all documents of the own school, a class incharge those of the own class.
create or replace function app.can_doc(p_name text) returns boolean language sql stable security definer set search_path = '' as $$
  select split_part(p_name, '/', 1) = app.my_school()::text and (app.my_role() = 'principal' or exists (select 1 from public.records r where r.school_id = app.my_school() and r.kind = 'studentDocs' and not r.deleted
    and r.sid = any(app.sids_of(array[app.my_class()])) and r.data->'docs' @> jsonb_build_array(jsonb_build_object('id', split_part(p_name, '/', 2))))) $$;
grant execute on function app.can_doc(text) to authenticated;
revoke execute on function app.can_doc(text) from public, anon;
drop policy if exists eduflow_docs_read on storage.objects;
create policy eduflow_docs_read on storage.objects for select to authenticated using (bucket_id = 'student-docs' and (app.can_doc(name) or (owner_id = (select auth.uid())::text and split_part(name, '/', 1) = (select app.my_school())::text)));
drop policy if exists eduflow_docs_add on storage.objects;
create policy eduflow_docs_add on storage.objects for insert to authenticated with check (bucket_id = 'student-docs' and split_part(name, '/', 1) = (select app.my_school())::text and ((select app.my_role()) = 'principal' or (select app.my_class()) is not null));
drop policy if exists eduflow_docs_delete on storage.objects;
create policy eduflow_docs_delete on storage.objects for delete to authenticated using (bucket_id = 'student-docs' and app.can_doc(name));
commit;
