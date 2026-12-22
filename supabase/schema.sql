-- OpenArion platform schema. Run in Supabase SQL Editor before enabling signup.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 email text not null,
 full_name text,
 role text not null default 'user' check(role in ('user','admin')),
 plan text not null default 'free' check(plan in ('free','premium')),
 credits bigint not null default 0 check(credits>=0),
 monthly_limit integer not null default 100 check(monthly_limit>=0),
 used_this_month integer not null default 0 check(used_this_month>=0),
 monthly_reset_at timestamptz not null default date_trunc('month',now()) + interval '1 month',
 disabled boolean not null default false,
 created_at timestamptz not null default now()
);
create table if not exists public.providers (
 id text primary key,
 name text not null,
 base_url text not null,
 api_key_env text not null,
 enabled boolean not null default false,
 created_at timestamptz not null default now(),
 constraint provider_env_name check(api_key_env ~ '^[A-Z][A-Z0-9_]{2,80}$')
);
create table if not exists public.models (
 id text primary key,
 name text not null,
 provider text not null references public.providers(id),
 upstream_model text not null,
 modality text not null default 'text' check(modality in ('text','image','audio')),
 access_tier text not null default 'free' check(access_tier in ('free','premium')),
 description text,
 enabled boolean not null default false,
 sort_order integer not null default 100,
 created_at timestamptz not null default now()
);
alter table public.profiles add column if not exists plan text not null default 'free' check(plan in ('free','premium'));
alter table public.models add column if not exists access_tier text not null default 'free' check(access_tier in ('free','premium'));

create table if not exists public.api_keys (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade,
 name text not null,
 prefix text not null,
 key_hash text not null unique,
 disabled boolean not null default false,
 created_at timestamptz not null default now(),
 last_used_at timestamptz
);
create table if not exists public.platform_settings (
 key text primary key,
 value jsonb not null,
 updated_at timestamptz not null default now()
);
create table if not exists public.mcp_connectors (
 id uuid primary key default gen_random_uuid(),
 name text not null,
 endpoint_url text not null,
 auth_env text,
 connector_type text not null default 'custom' check(connector_type in ('prebuilt','custom')),
 enabled boolean not null default false,
 allowed_tools text[] not null default '{}',
 created_at timestamptz not null default now()
);
alter table public.mcp_connectors enable row level security;

create table if not exists public.request_windows (
 user_id uuid primary key references public.profiles(id) on delete cascade,
 window_started_at timestamptz not null default now(),
 request_count integer not null default 0
);
create table if not exists public.usage_events (
 id bigint generated always as identity primary key,
 user_id uuid not null references public.profiles(id) on delete cascade,
 model_id text,
 request_type text not null default 'chat',
 created_at timestamptz not null default now()
);
create index if not exists usage_events_user_created_idx on public.usage_events(user_id,created_at desc);

-- Set this to the intended owner's exact email before enabling registration.
-- The first signup must match it; all other signups are blocked until the owner profile exists.
insert into public.platform_settings(key,value) values('initial_admin_email','null'::jsonb)
on conflict(key) do nothing;

-- Race-safe: the first account matching initial_admin_email becomes the initial administrator.
create or replace function public.openarion_create_profile()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare n bigint; target_email text; assigned_role text; begin
 perform pg_advisory_xact_lock(734829104);
 select count(*) into n from public.profiles;
 if n=0 then
  select value#>>'{}' into target_email from public.platform_settings where key='initial_admin_email';
  if target_email is null or lower(target_email)<>lower(coalesce(new.email,'')) then
   raise exception 'Initial admin email is not configured or does not match. Configure platform_settings.initial_admin_email before enabling registration.';
  end if;
  assigned_role:='admin';
 else assigned_role:='user'; end if;
 insert into public.profiles(id,email,full_name,role)
 values(new.id,coalesce(new.email,''),new.raw_user_meta_data->>'full_name',assigned_role)
 on conflict(id) do nothing;
 return new;
end $$;
drop trigger if exists openarion_auth_user_created on auth.users;
create trigger openarion_auth_user_created after insert on auth.users
for each row execute procedure public.openarion_create_profile();

-- Atomic quota + per-minute rate enforcement.
create or replace function public.openarion_consume_request(p_user_id uuid)
returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
declare p public.profiles%rowtype; lim integer; rpm integer; w public.request_windows%rowtype;
begin
 perform pg_advisory_xact_lock(hashtextextended(p_user_id::text,0));
 select * into p from public.profiles where id=p_user_id for update;
 if not found or p.disabled then return false; end if;
 if p.monthly_reset_at <= now() then
  update public.profiles set used_this_month=0,monthly_reset_at=date_trunc('month',now())+interval '1 month' where id=p_user_id returning * into p;
 end if;
 select coalesce((value#>>'{}')::integer,100) into lim from public.platform_settings where key='free_monthly_limit';
 if lim is null then lim:=p.monthly_limit; else lim:=least(lim,p.monthly_limit); end if;
 select (value#>>'{}')::integer into rpm from public.platform_settings where key='requests_per_minute';
 if rpm is null then rpm:=10; end if;
 if p.used_this_month>=lim then return false; end if;
 insert into public.request_windows(user_id,window_started_at,request_count) values(p_user_id,now(),1)
 on conflict(user_id) do update set
  window_started_at=case when request_windows.window_started_at<now()-interval '1 minute' then now() else request_windows.window_started_at end,
  request_count=case when request_windows.window_started_at<now()-interval '1 minute' then 1 else request_windows.request_count+1 end
 returning * into w;
 if w.request_count>rpm then return false; end if;
 update public.profiles set used_this_month=used_this_month+1 where id=p_user_id;
 insert into public.usage_events(user_id,request_type) values(p_user_id,'inference');
 return true;
end $$;
revoke all on function public.openarion_consume_request(uuid) from public,anon,authenticated;
grant execute on function public.openarion_consume_request(uuid) to service_role;

alter table public.profiles enable row level security;
alter table public.api_keys enable row level security;
alter table public.providers enable row level security;
alter table public.models enable row level security;
alter table public.platform_settings enable row level security;
alter table public.usage_events enable row level security;
alter table public.request_windows enable row level security;
drop policy if exists "profile self read" on public.profiles;
create policy "profile self read" on public.profiles for select to authenticated using(auth.uid()=id);
drop policy if exists "own api key read" on public.api_keys;
create policy "own api key read" on public.api_keys for select to authenticated using(auth.uid()=user_id);
drop policy if exists "public enabled model read" on public.models;
create policy "public enabled model read" on public.models for select to anon,authenticated using(enabled=true);
-- No client write policies. All privileged writes use the server-only service role.
grant select on public.profiles,public.api_keys,public.models to authenticated;
grant select on public.models to anon;
