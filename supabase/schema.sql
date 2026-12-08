-- Portfolio schema for Supabase (PostgreSQL).
-- Run once in the Supabase SQL editor, then run seed.sql.
-- Safe to re-run: every statement is idempotent.
--
-- Security model
--   * Row Level Security is ON for every table, with NO policy for visitors.
--   * The public roles ("anon", "authenticated") have no rights at all: the database
--     cannot be read or written from a browser, even with the public key.
--   * Only the FastAPI backend reaches the database, with the secret key (service_role),
--     which stays on the server in backend/.env.

-- ---------------------------------------------------------------- content

create table if not exists public.profile (
  id          smallint primary key default 1 check (id = 1),   -- single row
  name        text  not null,
  headline    jsonb not null,            -- {"en": "...", "fr": "..."}
  summary     jsonb not null,
  location    text,
  email       text,
  linkedin    text,
  github      text,
  whatsapp    text,                       -- international format, e.g. +33612345678
  photo       text,                       -- file in public/media
  languages   jsonb not null default '[]'    -- [{"name": {"en","fr"}, "level": {"en","fr"}}]
);

create table if not exists public.experiences (
  id          bigint generated always as identity primary key,
  sort_order  int   not null default 0,
  published   boolean not null default true,
  company     text  not null,
  location    text,
  role        jsonb not null,
  period      jsonb not null,
  stack       text[] not null default '{}',
  bullets     jsonb not null default '{"en": [], "fr": []}'
);

create table if not exists public.projects (
  id          bigint generated always as identity primary key,
  sort_order  int   not null default 0,
  published   boolean not null default true,
  title       jsonb not null,
  summary     jsonb not null,
  badge       jsonb,                       -- award or distinction
  period      jsonb,
  stack       text[] not null default '{}',
  bullets     jsonb not null default '{"en": [], "fr": []}',
  images      text[] not null default '{}',   -- files in public/media, e.g. media/fraud-pipeline.png
  video       text,                        -- file in public/media, e.g. media/geo-demo.mp4
  github      text,
  demo        text
);

create table if not exists public.education (
  id          bigint generated always as identity primary key,
  sort_order  int   not null default 0,
  school      jsonb not null,
  degree      jsonb not null,
  period      text  not null,
  note        jsonb
);

create table if not exists public.skills (
  id          bigint generated always as identity primary key,
  sort_order  int   not null default 0,
  category    jsonb not null,
  items       text[] not null default '{}'
);

create table if not exists public.certifications (
  id          bigint generated always as identity primary key,
  sort_order  int   not null default 0,
  issuer      text  not null,
  name        jsonb not null,
  score       jsonb,                       -- {"value": 915, "max": 990}
  url         text
);

-- ---------------------------------------------------------------- contact form

create table if not exists public.messages (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  name        text not null check (char_length(name) between 1 and 100),
  email       text not null check (char_length(email) <= 254
                                   and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  message     text not null check (char_length(message) between 10 and 2000)
);

-- Flood protection: at most 20 messages per hour, site-wide.
create or replace function public.messages_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.messages
      where created_at > now() - interval '1 hour') >= 20 then
    raise exception 'Too many messages, please try again later.';
  end if;
  return new;
end;
$$;

drop trigger if exists messages_rate_limit on public.messages;
create trigger messages_rate_limit
  before insert on public.messages
  for each row execute function public.messages_rate_limit();

-- ---------------------------------------------------------------- permissions

alter table public.profile        enable row level security;
alter table public.experiences    enable row level security;
alter table public.projects       enable row level security;
alter table public.education      enable row level security;
alter table public.skills         enable row level security;
alter table public.certifications enable row level security;
alter table public.messages       enable row level security;

-- No policy is created: with RLS on, that means "nobody" for the public roles.
drop policy if exists "public read" on public.profile;
drop policy if exists "public read" on public.experiences;
drop policy if exists "public read" on public.projects;
drop policy if exists "public read" on public.education;
drop policy if exists "public read" on public.skills;
drop policy if exists "public read" on public.certifications;
drop policy if exists "public insert" on public.messages;

revoke all on public.profile, public.experiences, public.projects, public.education,
              public.skills, public.certifications, public.messages
  from public, anon, authenticated;

-- The backend role: read content, add messages. Nothing else is needed.
grant select on public.profile, public.experiences, public.projects, public.education,
                public.skills, public.certifications
  to service_role;
grant select, insert on public.messages to service_role;

-- ---------------------------------------------------------------- API

-- One call returns the whole page, in the same shape as public/data/content.json.
-- Callable by the backend only.
create or replace function public.get_portfolio()
returns json
language sql
stable
security invoker
set search_path = ''
as $$
  select json_build_object(
    'profile', (
      select to_json(p) from (
        select name, headline, summary, location, email, linkedin, github, whatsapp, photo, languages
        from public.profile where id = 1
      ) p),
    'experiences', coalesce((
      select json_agg(e order by e.sort_order) from (
        select sort_order, company, location, role, period, stack, bullets
        from public.experiences where published
      ) e), '[]'::json),
    'projects', coalesce((
      select json_agg(x order by x.sort_order) from (
        select sort_order, title, summary, badge, period, stack, bullets, images, video, github, demo
        from public.projects where published
      ) x), '[]'::json),
    'education', coalesce((
      select json_agg(d order by d.sort_order) from (
        select sort_order, school, degree, period, note from public.education
      ) d), '[]'::json),
    'skills', coalesce((
      select json_agg(s order by s.sort_order) from (
        select sort_order, category, items from public.skills
      ) s), '[]'::json),
    'certifications', coalesce((
      select json_agg(c order by c.sort_order) from (
        select sort_order, issuer, name, score, url from public.certifications
      ) c), '[]'::json)
  );
$$;

revoke all on function public.get_portfolio() from public, anon, authenticated;
grant execute on function public.get_portfolio() to service_role;
