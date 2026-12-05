-- Belize Class Club portal schema.
-- Apply once to a clean Supabase project. No seed data: the database starts empty.
-- Access model: members are created only by admins (public signup is disabled in Auth);
-- every read requires an active member; ex-residents are deactivated, not deleted.

begin;

-- ---------------------------------------------------------------------------
-- UUIDv7 primary keys (RFC 9562): 48-bit Unix ms timestamp + random bits.
-- Postgres 17 has no native uuidv7(); switch defaults to uuidv7() on PG 18+.
-- ---------------------------------------------------------------------------
create or replace function public.uuid_generate_v7()
returns uuid
language sql
volatile
parallel safe
set search_path = ''
as $$
  select encode(
    set_bit(
      set_bit(
        overlay(
          uuid_send(gen_random_uuid())
          placing substring(int8send(floor(extract(epoch from clock_timestamp()) * 1000)::bigint) from 3)
          from 1 for 6
        ),
        52, 1
      ),
      53, 1
    ),
    'hex'
  )::uuid;
$$;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.user_role as enum ('condomino', 'conselho', 'admin');

create type public.pauta_category as enum (
  'eletrica', 'manutencao', 'seguranca', 'sustentabilidade', 'lazer', 'hidraulica'
);

create type public.pauta_event_kind as enum (
  'pauta_created', 'stage_started', 'stage_completed', 'stage_note', 'official_opinion', 'pauta_completed'
);

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

-- id mirrors auth.users.id (assigned by Supabase Auth), so it is the one non-v7 key.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  role public.user_role not null default 'condomino',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.units (
  id uuid primary key default public.uuid_generate_v7(),
  -- Apartment number: floors 1-30, units 01-03 (101..3003).
  label text not null unique check (label ~ '^([1-9]|[12][0-9]|30)0[1-3]$'),
  created_at timestamptz not null default now()
);

-- A person may belong to several units and a unit has several people.
create table public.unit_members (
  id uuid primary key default public.uuid_generate_v7(),
  unit_id uuid not null references public.units (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (unit_id, user_id)
);

-- Stages are an ordered list; the pauta's phase and completion are derived from it.
create or replace function public.is_valid_pauta_stages(stages jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    jsonb_typeof(stages) = 'array'
    and jsonb_array_length(stages) between 1 and 12
    and (
      select bool_and(
        jsonb_typeof(s) = 'object'
        and (s ->> 'id') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        and (s ->> 'type') in ('planejamento', 'cotacao', 'aprovacao', 'execucao', 'vistoria', 'outro')
        and (s ->> 'status') in ('waiting', 'working', 'done')
        and char_length(coalesce(s ->> 'title', '')) <= 80
        and ((s ->> 'type') <> 'outro' or char_length(trim(coalesce(s ->> 'title', ''))) > 0)
        and (s ->> 'start_date' is null or (s ->> 'start_date') ~ '^\d{4}-\d{2}-\d{2}$')
        and (s ->> 'end_date' is null or (s ->> 'end_date') ~ '^\d{4}-\d{2}-\d{2}$')
        and (s ->> 'start_date' is null or s ->> 'end_date' is null or (s ->> 'start_date') <= (s ->> 'end_date'))
        and char_length(coalesce(s ->> 'note', '')) <= 500
      )
      from jsonb_array_elements(stages) as s
    )
    and (select count(distinct s ->> 'id') = count(*) from jsonb_array_elements(stages) as s),
    false
  );
$$;

create or replace function public.default_pauta_stages()
returns jsonb
language sql
volatile
set search_path = ''
as $$
  select jsonb_agg(
    jsonb_build_object('id', gen_random_uuid(), 'type', t, 'title', null, 'status', 'waiting',
                       'start_date', null, 'end_date', null, 'note', null)
    order by ord
  )
  from unnest(array['planejamento', 'cotacao', 'execucao']) with ordinality as x(t, ord);
$$;

create table public.pautas (
  id uuid primary key default public.uuid_generate_v7(),
  title text not null check (char_length(title) between 3 and 200),
  category public.pauta_category not null,
  impact text not null default '' check (char_length(impact) <= 5000),
  summary text not null default '' check (char_length(summary) <= 5000),
  due_date date,
  completed_at date,
  stages jsonb not null default public.default_pauta_stages()
    constraint pautas_stages_check check (public.is_valid_pauta_stages(stages)),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.pauta_comments (
  id uuid primary key default public.uuid_generate_v7(),
  pauta_id uuid not null references public.pautas (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  content text not null check (char_length(trim(content)) between 1 and 5000),
  is_official_opinion boolean not null default false,
  created_at timestamptz not null default now()
);

-- Activity feed; written only by triggers.
create table public.pauta_events (
  id uuid primary key default public.uuid_generate_v7(),
  pauta_id uuid not null references public.pautas (id) on delete cascade,
  kind public.pauta_event_kind not null,
  stage_type text,
  stage_title text,
  detail text,
  actor_id uuid references public.profiles (id) on delete set null,
  -- clock_timestamp keeps events from one save in insertion order (now() is per transaction).
  created_at timestamptz not null default clock_timestamp()
);

-- ---------------------------------------------------------------------------
-- Indexes (unit_members.unit_id is covered by its unique constraint)
-- ---------------------------------------------------------------------------
create index unit_members_user_id_idx on public.unit_members (user_id);
create index pautas_created_by_idx on public.pautas (created_by);
create index pautas_due_date_idx on public.pautas (due_date);
create index pautas_completed_at_idx on public.pautas (completed_at);
create index pauta_comments_pauta_id_idx on public.pauta_comments (pauta_id);
create index pauta_comments_user_id_idx on public.pauta_comments (user_id);
create index pauta_events_pauta_id_idx on public.pauta_events (pauta_id);
create index pauta_events_actor_id_idx on public.pauta_events (actor_id);
create index pauta_events_created_at_idx on public.pauta_events (created_at desc);

-- ---------------------------------------------------------------------------
-- Role helpers. SECURITY DEFINER so RLS policies can read profiles without recursion;
-- kept in a non-exposed schema so they are not callable as /rpc endpoints.
-- ---------------------------------------------------------------------------
create schema if not exists private;
grant usage on schema private to authenticated;

create or replace function private.is_active_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select active from public.profiles where id = auth.uid()), false);
$$;

create or replace function private.is_board_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select active and role in ('conselho', 'admin') from public.profiles where id = auth.uid()),
    false
  );
$$;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select active and role = 'admin' from public.profiles where id = auth.uid()), false);
$$;

-- Admin member list; email lives in auth.users, which clients cannot read.
create or replace function public.admin_list_members()
returns table (
  id uuid,
  full_name text,
  email text,
  role public.user_role,
  active boolean,
  units text[],
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Only admins can list members' using errcode = '42501';
  end if;

  return query
    select
      p.id,
      p.full_name,
      u.email::text,
      p.role,
      p.active,
      coalesce(array_agg(un.label order by un.label) filter (where un.id is not null), '{}'::text[]),
      p.created_at
    from public.profiles p
    join auth.users u on u.id = p.id
    left join public.unit_members um on um.user_id = p.id
    left join public.units un on un.id = um.unit_id
    group by p.id, u.email
    order by p.active desc, p.full_name;
end;
$$;

-- ---------------------------------------------------------------------------
-- Service-role helpers used by the admin-members Edge Function
-- ---------------------------------------------------------------------------
create or replace function public.member_id_by_email(p_email text)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id from auth.users where lower(email) = lower(trim(p_email)) limit 1;
$$;

-- Replaces (or, with p_merge, extends) a member's units; unknown labels become new units.
create or replace function public.set_member_units(p_user_id uuid, p_labels text[], p_merge boolean default false)
returns text[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  normalized text[];
begin
  select coalesce(array_agg(distinct upper(trim(l))), '{}'::text[])
    into normalized
    from unnest(p_labels) as l
    where trim(l) <> '';

  insert into public.units (label)
    select l from unnest(normalized) as l
    on conflict (label) do nothing;

  if not p_merge then
    delete from public.unit_members um
      using public.units un
      where um.unit_id = un.id
        and um.user_id = p_user_id
        and not (un.label = any (normalized));
  end if;

  insert into public.unit_members (unit_id, user_id)
    select un.id, p_user_id from public.units un where un.label = any (normalized)
    on conflict (unit_id, user_id) do nothing;

  return array(
    select un.label
      from public.unit_members um
      join public.units un on un.id = um.unit_id
      where um.user_id = p_user_id
      order by un.label
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

-- Every auth user (created by an admin) gets a profile; the name comes from user metadata.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, left(coalesce(trim(new.raw_user_meta_data ->> 'full_name'), ''), 120));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger pautas_set_updated_at
  before update on public.pautas
  for each row execute function public.set_updated_at();

-- Completed when every stage is done; the date is the last stage end (or today, condo timezone).
create or replace function public.sync_pauta_completed_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (select 1 from jsonb_array_elements(new.stages) as s where s ->> 'status' <> 'done') then
    new.completed_at := coalesce(
      (select max((s ->> 'end_date')::date) from jsonb_array_elements(new.stages) as s),
      (now() at time zone 'America/Sao_Paulo')::date
    );
  else
    new.completed_at := null;
  end if;
  return new;
end;
$$;

create trigger pautas_sync_completed_at
  before insert or update on public.pautas
  for each row execute function public.sync_pauta_completed_at();

-- Activity events. SECURITY DEFINER (in the private schema) because clients cannot insert events.
create or replace function private.log_pauta_changes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  new_stage jsonb;
  old_stage jsonb;
begin
  if tg_op = 'INSERT' then
    insert into public.pauta_events (pauta_id, kind, actor_id) values (new.id, 'pauta_created', actor);
    return null;
  end if;

  for new_stage in select value from jsonb_array_elements(new.stages) loop
    select value into old_stage
      from jsonb_array_elements(old.stages)
      where value ->> 'id' = new_stage ->> 'id';

    if (new_stage ->> 'status') is distinct from (old_stage ->> 'status') then
      if new_stage ->> 'status' in ('working', 'done') then
        insert into public.pauta_events (pauta_id, kind, stage_type, stage_title, actor_id)
        values (
          new.id,
          case new_stage ->> 'status' when 'working' then 'stage_started' else 'stage_completed' end::public.pauta_event_kind,
          new_stage ->> 'type', nullif(trim(new_stage ->> 'title'), ''), actor
        );
      end if;
    elsif coalesce(new_stage ->> 'note', '') <> coalesce(old_stage ->> 'note', '')
          and coalesce(trim(new_stage ->> 'note'), '') <> '' then
      insert into public.pauta_events (pauta_id, kind, stage_type, stage_title, detail, actor_id)
      values (new.id, 'stage_note', new_stage ->> 'type', nullif(trim(new_stage ->> 'title'), ''),
              new_stage ->> 'note', actor);
    end if;
  end loop;

  if new.completed_at is not null and old.completed_at is null then
    insert into public.pauta_events (pauta_id, kind, actor_id) values (new.id, 'pauta_completed', actor);
  end if;
  return null;
end;
$$;

create trigger pautas_log_changes
  after insert or update of stages on public.pautas
  for each row execute function private.log_pauta_changes();

create or replace function private.log_official_opinion()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.is_official_opinion then
    insert into public.pauta_events (pauta_id, kind, actor_id) values (new.pauta_id, 'official_opinion', new.user_id);
  end if;
  return null;
end;
$$;

create trigger pauta_comments_log_official
  after insert on public.pauta_comments
  for each row execute function private.log_official_opinion();

-- ---------------------------------------------------------------------------
-- Row Level Security: everything requires an active member
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.units enable row level security;
alter table public.unit_members enable row level security;
alter table public.pautas enable row level security;
alter table public.pauta_comments enable row level security;
alter table public.pauta_events enable row level security;

-- profiles (role/active are changed only by the Edge Function with the service role)
create policy "Active members read profiles"
  on public.profiles for select
  to authenticated
  using ((select private.is_active_member()));

create policy "Members update their own name"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()) and (select private.is_active_member()))
  with check (id = (select auth.uid()));

-- units / unit_members (written only by the Edge Function)
create policy "Active members read units"
  on public.units for select
  to authenticated
  using ((select private.is_active_member()));

create policy "Active members read unit memberships"
  on public.unit_members for select
  to authenticated
  using ((select private.is_active_member()));

-- pautas
create policy "Active members read pautas"
  on public.pautas for select
  to authenticated
  using ((select private.is_active_member()));

create policy "Board members create pautas"
  on public.pautas for insert
  to authenticated
  with check ((select private.is_board_member()) and created_by = (select auth.uid()));

create policy "Board members update pautas"
  on public.pautas for update
  to authenticated
  using ((select private.is_board_member()))
  with check ((select private.is_board_member()));

create policy "Board members delete pautas"
  on public.pautas for delete
  to authenticated
  using ((select private.is_board_member()));

-- pauta_comments
create policy "Active members read comments"
  on public.pauta_comments for select
  to authenticated
  using ((select private.is_active_member()));

create policy "Active members comment"
  on public.pauta_comments for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and (select private.is_active_member())
    and (not is_official_opinion or (select private.is_board_member()))
  );

create policy "Authors and admins delete comments"
  on public.pauta_comments for delete
  to authenticated
  using (
    (user_id = (select auth.uid()) and (select private.is_active_member()))
    or (select private.is_admin())
  );

-- pauta_events
create policy "Active members read events"
  on public.pauta_events for select
  to authenticated
  using ((select private.is_active_member()));

-- ---------------------------------------------------------------------------
-- Grants: anon gets nothing; authenticated is narrowed to the columns it may write
-- ---------------------------------------------------------------------------
revoke all on table public.profiles, public.units, public.unit_members, public.pautas, public.pauta_comments,
  public.pauta_events from anon, authenticated;
grant all on table public.profiles, public.units, public.unit_members, public.pautas, public.pauta_comments,
  public.pauta_events to service_role;

grant select on table public.profiles to authenticated;
grant update (full_name) on table public.profiles to authenticated;

grant select on table public.units, public.unit_members to authenticated;

grant select on table public.pautas to authenticated;
grant insert (title, category, impact, summary, due_date, stages) on table public.pautas to authenticated;
grant update (title, category, impact, summary, due_date, stages) on table public.pautas to authenticated;
grant delete on table public.pautas to authenticated;

grant select on table public.pauta_comments to authenticated;
grant insert (pauta_id, content, is_official_opinion) on table public.pauta_comments to authenticated;
grant delete on table public.pauta_comments to authenticated;

grant select on table public.pauta_events to authenticated;

revoke execute on function public.uuid_generate_v7() from public, anon;
revoke execute on function public.is_valid_pauta_stages(jsonb) from public, anon;
revoke execute on function private.is_active_member() from public, anon;
revoke execute on function private.is_board_member() from public, anon;
revoke execute on function private.is_admin() from public, anon;
revoke execute on function public.admin_list_members() from public, anon;
revoke execute on function public.member_id_by_email(text) from public, anon, authenticated;
revoke execute on function public.set_member_units(uuid, text[], boolean) from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.set_updated_at() from public, anon, authenticated;
revoke execute on function public.sync_pauta_completed_at() from public, anon, authenticated;
revoke execute on function public.default_pauta_stages() from public, anon;
revoke execute on function private.log_pauta_changes() from public, anon, authenticated;
revoke execute on function private.log_official_opinion() from public, anon, authenticated;

grant execute on function public.uuid_generate_v7() to authenticated, service_role;
grant execute on function public.is_valid_pauta_stages(jsonb) to authenticated, service_role;
grant execute on function public.default_pauta_stages() to authenticated, service_role;
grant execute on function private.is_active_member() to authenticated;
grant execute on function private.is_board_member() to authenticated;
grant execute on function private.is_admin() to authenticated;
grant execute on function public.admin_list_members() to authenticated;
grant execute on function public.member_id_by_email(text) to service_role;
grant execute on function public.set_member_units(uuid, text[], boolean) to service_role;

commit;
