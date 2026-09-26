-- UNKNOWN Marketing Solution — Supabase schema
-- Run in Supabase SQL editor (Dashboard → SQL).
-- Admin CMS writes require SUPABASE_SERVICE_ROLE_KEY (bypasses RLS).

create extension if not exists "pgcrypto";

-- Projects / case studies
create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  client text not null default '',
  industry text not null default '',
  services text[] default '{}',
  filters text[] default '{}',
  cover_image text default '',
  challenge text default '',
  objective text default '',
  strategy text default '',
  idea text default '',
  execution text default '',
  results jsonb default '[]',
  gallery text[] default '{}',
  featured boolean default false,
  published boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists services (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  category text not null default 'marketing',
  short_description text default '',
  description text default '',
  offerings text[] default '{}',
  process text[] default '{}',
  faqs jsonb default '[]',
  published boolean default true,
  sort_order int default 0
);

create table if not exists industries (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text default '',
  capabilities text[] default '{}',
  visual text default '',
  published boolean default true
);

create table if not exists articles (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  excerpt text default '',
  category text default 'news',
  cover_image text default '',
  author text default '',
  date date,
  content text default '',
  featured boolean default false,
  published boolean default false,
  created_at timestamptz default now()
);

create table if not exists team_members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  position text default '',
  bio text default '',
  photo text default '',
  sort_order int default 0,
  published boolean default true
);

create table if not exists clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  industry text default '',
  logo text default '',
  published boolean default true
);

create table if not exists testimonials (
  id uuid primary key default gen_random_uuid(),
  quote text not null,
  name text default '',
  position text default '',
  company text default '',
  published boolean default true
);

create table if not exists site_stats (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  value text not null,
  verified boolean default false,
  sort_order int default 0
);

create table if not exists inquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  company text,
  email text not null,
  phone text,
  industry text,
  website text,
  location text,
  needs text[] default '{}',
  description text,
  budget text,
  timeline text,
  status text default 'new',
  created_at timestamptz default now()
);

create table if not exists jobs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  department text default '',
  location text default '',
  type text default '',
  description text default '',
  open boolean default true
);

-- Homepage + site settings (JSON blobs matching the CMS editors)
create table if not exists cms_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz default now()
);

insert into cms_settings (key, value)
values
  ('home', '{
    "heroEyebrow":"","heroLine1":"","heroLine2":"","heroSub":"",
    "brandHeadline":"","brandCopy":"",
    "servicesHeading":"","servicesSub":"",
    "workEyebrow":"","workHeadline":"",
    "whyHeadline":"","industriesHeadline":"",
    "aboutEyebrow":"","aboutHeadline":"","aboutCopy":"",
    "clientsHeadline":"","ctaHeadline":"","ctaTagline":"",
    "showServices":false,"showWork":false,"showWhy":false,
    "showIndustries":false,"showNumbers":false,"showAbout":false,
    "showClients":false,"showCta":false
  }'::jsonb),
  ('site', '{
    "name":"UNKNOWN Marketing Solution","tagline":"",
    "email":"","phone":"","location":"",
    "keywords":[],
    "social":{"instagram":"","linkedin":"","facebook":"","tiktok":""}
  }'::jsonb)
on conflict (key) do nothing;

-- RLS
alter table projects enable row level security;
alter table services enable row level security;
alter table industries enable row level security;
alter table articles enable row level security;
alter table team_members enable row level security;
alter table clients enable row level security;
alter table testimonials enable row level security;
alter table site_stats enable row level security;
alter table inquiries enable row level security;
alter table jobs enable row level security;
alter table cms_settings enable row level security;

-- Recreate policies safely
drop policy if exists "Public read projects" on projects;
drop policy if exists "Public read services" on services;
drop policy if exists "Public read industries" on industries;
drop policy if exists "Public read articles" on articles;
drop policy if exists "Public read team" on team_members;
drop policy if exists "Public read clients" on clients;
drop policy if exists "Public read testimonials" on testimonials;
drop policy if exists "Public read stats" on site_stats;
drop policy if exists "Public read jobs" on jobs;
drop policy if exists "Public read cms_settings" on cms_settings;
drop policy if exists "Public insert inquiries" on inquiries;
drop policy if exists "Admin all projects" on projects;
drop policy if exists "Admin all services" on services;
drop policy if exists "Admin all industries" on industries;
drop policy if exists "Admin all articles" on articles;
drop policy if exists "Admin all team" on team_members;
drop policy if exists "Admin all clients" on clients;
drop policy if exists "Admin all testimonials" on testimonials;
drop policy if exists "Admin all stats" on site_stats;
drop policy if exists "Admin all inquiries" on inquiries;
drop policy if exists "Admin all jobs" on jobs;
drop policy if exists "Admin all cms_settings" on cms_settings;

-- Public read for published content (anon key)
create policy "Public read projects" on projects for select using (published = true);
create policy "Public read services" on services for select using (published = true);
create policy "Public read industries" on industries for select using (published = true);
create policy "Public read articles" on articles for select using (published = true);
create policy "Public read team" on team_members for select using (published = true);
create policy "Public read clients" on clients for select using (published = true);
create policy "Public read testimonials" on testimonials for select using (published = true);
create policy "Public read stats" on site_stats for select using (verified = true);
create policy "Public read jobs" on jobs for select using (open = true);
create policy "Public read cms_settings" on cms_settings for select using (true);

-- Anyone can submit inquiries
create policy "Public insert inquiries" on inquiries for insert with check (true);

-- Authenticated Supabase users (optional) — service role bypasses RLS for CMS cookie auth
create policy "Admin all projects" on projects for all using (auth.role() = 'authenticated');
create policy "Admin all services" on services for all using (auth.role() = 'authenticated');
create policy "Admin all industries" on industries for all using (auth.role() = 'authenticated');
create policy "Admin all articles" on articles for all using (auth.role() = 'authenticated');
create policy "Admin all team" on team_members for all using (auth.role() = 'authenticated');
create policy "Admin all clients" on clients for all using (auth.role() = 'authenticated');
create policy "Admin all testimonials" on testimonials for all using (auth.role() = 'authenticated');
create policy "Admin all stats" on site_stats for all using (auth.role() = 'authenticated');
create policy "Admin all inquiries" on inquiries for all using (auth.role() = 'authenticated');
create policy "Admin all jobs" on jobs for all using (auth.role() = 'authenticated');
create policy "Admin all cms_settings" on cms_settings for all using (auth.role() = 'authenticated');
