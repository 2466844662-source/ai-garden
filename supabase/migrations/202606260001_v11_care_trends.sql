-- Garden AI v1.1 backend: care assistant and California trends.
-- Safe for an existing v1 database. External notification delivery and live weather feeds are intentionally out of scope.

create extension if not exists pgcrypto;

create table if not exists public.user_gardens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source_project_id uuid references public.garden_plans(id) on delete set null,
  name text not null default 'My garden',
  region text not null,
  timezone text not null default 'America/Los_Angeles',
  location_data jsonb not null default '{}'::jsonb,
  climate_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, source_project_id),
  constraint user_gardens_region_check check (region in ('los_angeles','san_diego','bay_area','sacramento','inland_empire','coastal','desert','northern_california'))
);

create table if not exists public.garden_plants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  garden_id uuid not null references public.user_gardens(id) on delete cascade,
  source_project_id uuid references public.garden_plans(id) on delete set null,
  source_placement_code text,
  plant_id text not null,
  common_name text not null,
  scientific_name text,
  cultivar text,
  photo_path text,
  planting_area text,
  position jsonb not null default '{}'::jsonb,
  planted_at date,
  nursery_size text,
  quantity integer not null default 1 check(quantity between 1 and 1000),
  stage text not null default 'planned',
  light text,
  water_group text,
  health_status text not null default 'unknown',
  notes text,
  last_photo_path text,
  removed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, garden_id, source_project_id, source_placement_code),
  constraint garden_plants_stage_check check (stage in ('planned','purchased','planted','establishment','mature','removed')),
  constraint garden_plants_health_check check (health_status in ('unknown','healthy','watch','stressed','dead')),
  constraint garden_plants_light_check check (light is null or light in ('full','partial','shade'))
);

create table if not exists public.care_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  garden_id uuid not null references public.user_gardens(id) on delete cascade,
  garden_plant_id uuid references public.garden_plants(id) on delete cascade,
  task_key text not null,
  type text not null,
  title jsonb not null,
  description jsonb not null,
  due_date date not null,
  priority text not null default 'normal',
  status text not null default 'open',
  source text not null default 'rule',
  rule_version text not null default 'v1.1',
  weather_context jsonb not null default '{}'::jsonb,
  dismissed_type boolean not null default false,
  completed_at timestamptz,
  skipped_at timestamptz,
  snoozed_until date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, garden_id, task_key),
  constraint care_tasks_type_check check (type in ('establishment_check','watering','fertilizing','pruning','pinching','weeding','mulching','repotting','bloom','dormancy','frost','heat','rain','wind','pest_watch','custom')),
  constraint care_tasks_priority_check check (priority in ('low','normal','high','urgent')),
  constraint care_tasks_status_check check (status in ('open','completed','skipped','snoozed','dismissed'))
);

create table if not exists public.care_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  care_task_id uuid not null references public.care_tasks(id) on delete cascade,
  event_type text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint care_events_type_check check (event_type in ('completed','skipped','snoozed','dismissed','created','updated'))
);

create table if not exists public.notification_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  weekly_summary boolean not null default true,
  urgent_weather boolean not null default true,
  establishment_reminders boolean not null default true,
  channels jsonb not null default '{"email": true, "app": true, "push": false}'::jsonb,
  quiet_hours jsonb not null default '{"start": "20:00", "end": "08:00"}'::jsonb,
  timezone text not null default 'America/Los_Angeles',
  unsubscribed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.weekly_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  garden_id uuid not null references public.user_gardens(id) on delete cascade,
  week_start date not null,
  week_end date not null,
  content jsonb not null,
  created_at timestamptz not null default now(),
  unique(user_id, garden_id, week_start)
);

create table if not exists public.trend_signals (
  id uuid primary key default gen_random_uuid(),
  region text not null,
  plant_id text,
  style_id text,
  signal_type text not null,
  score numeric not null check(score >= 0 and score <= 100),
  source_name text not null,
  source_url text,
  observed_at date not null,
  updated_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  constraint trend_signals_region_check check (region in ('los_angeles','san_diego','bay_area','sacramento','inland_empire','coastal','desert','northern_california')),
  constraint trend_signals_subject_check check (plant_id is not null or style_id is not null),
  constraint trend_signals_type_check check (signal_type in ('curated','search','nursery_feed','garden_ai_usage','community_adoption','safety_block'))
);

create table if not exists public.regional_rankings (
  id uuid primary key default gen_random_uuid(),
  region text not null,
  subject_type text not null,
  subject_id text not null,
  local_trend_score numeric not null check(local_trend_score >= 0 and local_trend_score <= 100),
  source_summary jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  is_active boolean not null default true,
  unique(region, subject_type, subject_id),
  constraint regional_rankings_region_check check (region in ('los_angeles','san_diego','bay_area','sacramento','inland_empire','coastal','desert','northern_california')),
  constraint regional_rankings_subject_type_check check (subject_type in ('plant','style'))
);

create index if not exists user_gardens_user_updated_idx on public.user_gardens(user_id, updated_at desc);
create index if not exists garden_plants_garden_idx on public.garden_plants(garden_id, updated_at desc);
create index if not exists care_tasks_garden_due_idx on public.care_tasks(garden_id, due_date, status);
create index if not exists weekly_reports_garden_week_idx on public.weekly_reports(garden_id, week_start desc);
create index if not exists trend_signals_region_idx on public.trend_signals(region, is_active, updated_at desc);
create index if not exists regional_rankings_region_idx on public.regional_rankings(region, subject_type, is_active, local_trend_score desc);

drop trigger if exists user_gardens_touch_updated_at on public.user_gardens;
create trigger user_gardens_touch_updated_at before update on public.user_gardens
for each row execute function public.touch_updated_at();
drop trigger if exists garden_plants_touch_updated_at on public.garden_plants;
create trigger garden_plants_touch_updated_at before update on public.garden_plants
for each row execute function public.touch_updated_at();
drop trigger if exists care_tasks_touch_updated_at on public.care_tasks;
create trigger care_tasks_touch_updated_at before update on public.care_tasks
for each row execute function public.touch_updated_at();
drop trigger if exists notification_preferences_touch_updated_at on public.notification_preferences;
create trigger notification_preferences_touch_updated_at before update on public.notification_preferences
for each row execute function public.touch_updated_at();

alter table public.user_gardens enable row level security;
alter table public.garden_plants enable row level security;
alter table public.care_tasks enable row level security;
alter table public.care_events enable row level security;
alter table public.notification_preferences enable row level security;
alter table public.weekly_reports enable row level security;
alter table public.trend_signals enable row level security;
alter table public.regional_rankings enable row level security;

drop policy if exists user_gardens_v11_owner on public.user_gardens;
create policy user_gardens_v11_owner on public.user_gardens for all to authenticated
  using(user_id = auth.uid()) with check(user_id = auth.uid());
drop policy if exists garden_plants_v11_owner on public.garden_plants;
create policy garden_plants_v11_owner on public.garden_plants for all to authenticated
  using(user_id = auth.uid()) with check(user_id = auth.uid());
drop policy if exists care_tasks_v11_owner on public.care_tasks;
create policy care_tasks_v11_owner on public.care_tasks for all to authenticated
  using(user_id = auth.uid()) with check(user_id = auth.uid());
drop policy if exists care_events_v11_owner on public.care_events;
create policy care_events_v11_owner on public.care_events for select to authenticated using(user_id = auth.uid());
drop policy if exists notification_preferences_v11_owner on public.notification_preferences;
create policy notification_preferences_v11_owner on public.notification_preferences for all to authenticated
  using(user_id = auth.uid()) with check(user_id = auth.uid());
drop policy if exists weekly_reports_v11_owner on public.weekly_reports;
create policy weekly_reports_v11_owner on public.weekly_reports for all to authenticated
  using(user_id = auth.uid()) with check(user_id = auth.uid());
drop policy if exists trend_signals_v11_read on public.trend_signals;
create policy trend_signals_v11_read on public.trend_signals for select to authenticated using(is_active = true);
drop policy if exists regional_rankings_v11_read on public.regional_rankings;
create policy regional_rankings_v11_read on public.regional_rankings for select to authenticated using(is_active = true);

grant select, insert, update, delete on public.user_gardens to authenticated;
grant select, insert, update, delete on public.garden_plants to authenticated;
grant select, insert, update, delete on public.care_tasks to authenticated;
grant select on public.care_events to authenticated;
grant select, insert, update on public.notification_preferences to authenticated;
grant select, insert, update on public.weekly_reports to authenticated;
grant select on public.trend_signals, public.regional_rankings to authenticated;
