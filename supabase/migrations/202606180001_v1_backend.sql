-- Garden AI v1 production backend. Safe for both an empty database and the prototype schema.
create extension if not exists pgcrypto;

create table if not exists public.garden_plans (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  user_id uuid not null references auth.users(id) on delete cascade
);

create table if not exists public.user_profiles (
  id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  display_name text, default_zip_code text, avatar_url text
);

alter table public.garden_plans add column if not exists updated_at timestamptz not null default now();
alter table public.garden_plans add column if not exists title text not null default 'Untitled garden';
alter table public.garden_plans add column if not exists status text not null default 'draft';
alter table public.garden_plans add column if not exists draft_version integer not null default 1;
alter table public.garden_plans add column if not exists location_data jsonb not null default '{}'::jsonb;
alter table public.garden_plans add column if not exists climate_data jsonb not null default '{}'::jsonb;
alter table public.garden_plans add column if not exists preferences jsonb not null default '{}'::jsonb;
alter table public.garden_plans add column if not exists scene_analysis jsonb not null default '{}'::jsonb;
alter table public.garden_plans add column if not exists identified_plants jsonb not null default '[]'::jsonb;
alter table public.garden_plans add column if not exists plant_recommendations jsonb not null default '[]'::jsonb;
alter table public.garden_plans add column if not exists selected_plants jsonb not null default '[]'::jsonb;
alter table public.garden_plans add column if not exists design_concept jsonb not null default '{}'::jsonb;
alter table public.garden_plans add column if not exists perspective jsonb not null default '{}'::jsonb;
alter table public.garden_plans add column if not exists planting_placements jsonb not null default '[]'::jsonb;
alter table public.garden_plans add column if not exists garden_analysis jsonb not null default '{}'::jsonb;
alter table public.garden_plans add column if not exists render_plan jsonb not null default '{}'::jsonb;
alter table public.garden_plans add column if not exists original_path text;
alter table public.garden_plans add column if not exists mask_path text;
alter table public.garden_plans add column if not exists result_path text;
alter table public.garden_plans add column if not exists credibility text;
alter table public.garden_plans add column if not exists rule_version text not null default 'v1';
alter table public.garden_plans add column if not exists prompt_version text;
alter table public.garden_plans add column if not exists source_metadata jsonb not null default '{}'::jsonb;
-- Prototype compatibility fields remain readable during the v1 frontend migration.
alter table public.garden_plans add column if not exists photo_url text;
alter table public.garden_plans add column if not exists zip_code text;
alter table public.garden_plans add column if not exists city_name text;
alter table public.garden_plans add column if not exists climate_zone text;
alter table public.garden_plans add column if not exists preview_image_url text;
alter table public.garden_plans add column if not exists preview_source_type text;
alter table public.garden_plans add column if not exists preview_versions jsonb not null default '[]'::jsonb;
alter table public.garden_plans add column if not exists seasonal_preview_versions jsonb not null default '[]'::jsonb;
alter table public.garden_plans add column if not exists generation_status text not null default 'draft';
alter table public.garden_plans add column if not exists generation_error text;
alter table public.garden_plans add column if not exists is_favorite boolean not null default false;

do $$ begin
  alter table public.garden_plans add constraint garden_plans_v1_status_check
    check (status in ('draft', 'ready', 'generated', 'failed'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.garden_plans add constraint garden_plans_v1_credibility_check
    check (credibility is null or credibility = 'high');
exception when duplicate_object then null; end $$;

create table if not exists public.generation_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  garden_plan_id uuid not null references public.garden_plans(id) on delete cascade,
  quota_date date not null,
  idempotency_key text not null,
  request_hash text not null,
  status text not null default 'reserved',
  provider text,
  fallback_provider text,
  result_path text,
  error_code text,
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  started_at timestamptz,
  completed_at timestamptz,
  expires_at timestamptz not null default (now() + interval '10 minutes'),
  unique (user_id, idempotency_key),
  constraint generation_jobs_status_check check (status in ('reserved','processing','succeeded','failed','expired')),
  constraint generation_jobs_provider_check check (provider is null or provider in ('openai','dashscope')),
  constraint generation_jobs_fallback_check check (fallback_provider is null or fallback_provider = 'dashscope')
);

create table if not exists public.deletion_audits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  target_type text not null check (target_type in ('project','account')),
  target_id uuid,
  status text not null check (status in ('started','failed','completed')),
  error_code text,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table if not exists public.asset_uploads (
  path text primary key, user_id uuid not null references auth.users(id) on delete cascade,
  garden_plan_id uuid not null references public.garden_plans(id) on delete cascade,
  kind text not null check(kind in ('original','mask')), content_type text not null,
  size_bytes integer not null check(size_bytes between 1 and 10485760),
  width integer not null check(width between 1 and 4096), height integer not null check(height between 1 and 4096),
  checksum text not null, created_at timestamptz not null default now()
);

create table if not exists public.external_api_usage (
  user_id uuid not null references auth.users(id) on delete cascade, api text not null,
  window_start timestamptz not null, request_count integer not null default 0,
  primary key(user_id, api, window_start)
);

create index if not exists garden_plans_user_updated_idx on public.garden_plans(user_id, updated_at desc);
create index if not exists generation_jobs_user_date_idx on public.generation_jobs(user_id, quota_date, status);
create index if not exists generation_jobs_plan_idx on public.generation_jobs(garden_plan_id, created_at desc);

create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$ begin new.updated_at = now(); return new; end $$;
drop trigger if exists garden_plans_touch_updated_at on public.garden_plans;
create trigger garden_plans_touch_updated_at before update on public.garden_plans
for each row execute function public.touch_updated_at();
drop trigger if exists generation_jobs_touch_updated_at on public.generation_jobs;
create trigger generation_jobs_touch_updated_at before update on public.generation_jobs
for each row execute function public.touch_updated_at();

create or replace function public.create_v1_garden_plan(p_title text default null, p_draft_version integer default 1)
returns public.garden_plans language plpgsql security definer set search_path = '' as $$
declare v_user uuid := auth.uid(); v_plan public.garden_plans;
begin
  if v_user is null then raise exception using errcode = '42501', message = 'AUTH_REQUIRED'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_user::text, 0));
  if (select count(*) from public.garden_plans where user_id = v_user) >= 5 then
    raise exception using errcode = 'P0001', message = 'PROJECT_LIMIT_REACHED';
  end if;
  insert into public.garden_plans(user_id, title, draft_version)
  values (v_user, coalesce(nullif(trim(p_title), ''), 'Untitled garden'), p_draft_version)
  returning * into v_plan;
  return v_plan;
end $$;

create or replace function public.reserve_generation_job(
  p_project_id uuid, p_idempotency_key text, p_request_hash text
) returns public.generation_jobs language plpgsql security definer set search_path = '' as $$
declare v_user uuid := auth.uid(); v_date date; v_job public.generation_jobs; v_active integer;
begin
  if v_user is null then raise exception using errcode = '42501', message = 'AUTH_REQUIRED'; end if;
  if not exists(select 1 from public.garden_plans where id = p_project_id and user_id = v_user) then
    raise exception using errcode = 'P0002', message = 'PROJECT_NOT_FOUND';
  end if;
  select * into v_job from public.generation_jobs where user_id = v_user and idempotency_key = p_idempotency_key;
  if found then
    if v_job.request_hash <> p_request_hash then raise exception using errcode = 'P0001', message = 'IDEMPOTENCY_CONFLICT'; end if;
    return v_job;
  end if;
  perform pg_advisory_xact_lock(hashtextextended(v_user::text, 1));
  select * into v_job from public.generation_jobs where user_id = v_user and idempotency_key = p_idempotency_key;
  if found then
    if v_job.request_hash <> p_request_hash then raise exception using errcode = 'P0001', message = 'IDEMPOTENCY_CONFLICT'; end if;
    return v_job;
  end if;
  update public.generation_jobs set status = 'expired', completed_at = now(), error_code = 'JOB_EXPIRED'
    where user_id = v_user and status in ('reserved','processing') and expires_at <= now();
  v_date := (now() at time zone 'America/Los_Angeles')::date;
  select count(*) into v_active from public.generation_jobs
    where user_id = v_user and quota_date = v_date and status in ('reserved','processing','succeeded');
  if v_active >= 3 then raise exception using errcode = 'P0001', message = 'DAILY_GENERATION_LIMIT'; end if;
  insert into public.generation_jobs(user_id, garden_plan_id, quota_date, idempotency_key, request_hash)
  values(v_user, p_project_id, v_date, p_idempotency_key, p_request_hash) returning * into v_job;
  return v_job;
end $$;

create or replace function public.generation_quota_state()
returns table(quota_date date, succeeded bigint, reserved bigint, remaining bigint)
language sql security definer set search_path = '' stable as $$
  with q as (select (now() at time zone 'America/Los_Angeles')::date d), counts as (
    select count(*) filter(where status = 'succeeded') succeeded,
      count(*) filter(where status in ('reserved','processing') and expires_at > now()) reserved
    from public.generation_jobs, q where user_id = auth.uid() and quota_date = q.d
  ) select q.d, counts.succeeded, counts.reserved,
    greatest(0, 3 - counts.succeeded - counts.reserved) from q, counts;
$$;

create or replace function public.consume_external_api_limit(p_api text, p_limit integer, p_window_minutes integer)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_user uuid := auth.uid(); v_window timestamptz; v_count integer;
begin
  if v_user is null then raise exception using errcode = '42501', message = 'AUTH_REQUIRED'; end if;
  v_window := to_timestamp(floor(extract(epoch from now()) / (p_window_minutes * 60)) * (p_window_minutes * 60));
  perform pg_advisory_xact_lock(hashtextextended(v_user::text || p_api, 2));
  insert into public.external_api_usage(user_id, api, window_start, request_count) values(v_user, p_api, v_window, 1)
    on conflict(user_id, api, window_start) do update set request_count = public.external_api_usage.request_count + 1
    returning request_count into v_count;
  return v_count <= p_limit;
end $$;

alter table public.garden_plans enable row level security;
alter table public.generation_jobs enable row level security;
alter table public.deletion_audits enable row level security;
alter table public.user_profiles enable row level security;
alter table public.asset_uploads enable row level security;
alter table public.external_api_usage enable row level security;
drop policy if exists garden_plans_v1_owner on public.garden_plans;
create policy garden_plans_v1_owner on public.garden_plans for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists generation_jobs_v1_owner on public.generation_jobs;
create policy generation_jobs_v1_owner on public.generation_jobs for select to authenticated using (user_id = auth.uid());
drop policy if exists deletion_audits_v1_owner on public.deletion_audits;
create policy deletion_audits_v1_owner on public.deletion_audits for select to authenticated using (user_id = auth.uid());
drop policy if exists user_profiles_v1_owner on public.user_profiles;
create policy user_profiles_v1_owner on public.user_profiles for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists asset_uploads_v1_owner on public.asset_uploads;
create policy asset_uploads_v1_owner on public.asset_uploads for all to authenticated using(user_id = auth.uid()) with check(user_id = auth.uid());
grant select, insert, update, delete on public.garden_plans to authenticated;
grant select, insert, update, delete on public.user_profiles to authenticated;
grant select, insert, delete on public.asset_uploads to authenticated;
grant select on public.generation_jobs, public.deletion_audits to authenticated;
grant execute on function public.create_v1_garden_plan(text, integer) to authenticated;
grant execute on function public.reserve_generation_job(uuid, text, text) to authenticated;
grant execute on function public.generation_quota_state() to authenticated;
grant execute on function public.consume_external_api_limit(text, integer, integer) to authenticated;

insert into storage.buckets(id, name, public) values('garden-assets','garden-assets',false)
on conflict(id) do update set public = false;
drop policy if exists garden_assets_v1_owner on storage.objects;
create policy garden_assets_v1_owner on storage.objects for all to authenticated
using (bucket_id = 'garden-assets' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'garden-assets' and (storage.foldername(name))[1] = auth.uid()::text);
