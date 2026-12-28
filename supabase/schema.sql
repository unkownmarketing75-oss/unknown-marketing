-- UNKNOWN Marketing CMS — isolated schema (safe on shared Supabase DBs)
-- Run once against DATABASE_URL.

create extension if not exists "pgcrypto";

create schema if not exists unknown_marketing;

create table if not exists unknown_marketing.projects (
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

create table if not exists unknown_marketing.services (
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

create table if not exists unknown_marketing.industries (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text default '',
  capabilities text[] default '{}',
  visual text default '',
  published boolean default true
);

create table if not exists unknown_marketing.articles (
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

create table if not exists unknown_marketing.team_members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  position text default '',
  bio text default '',
  photo text default '',
  sort_order int default 0,
  published boolean default true
);

create table if not exists unknown_marketing.clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  industry text default '',
  logo text default '',
  published boolean default true
);

create table if not exists unknown_marketing.testimonials (
  id uuid primary key default gen_random_uuid(),
  quote text not null,
  name text default '',
  position text default '',
  company text default '',
  published boolean default true
);

create table if not exists unknown_marketing.site_stats (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  value text not null,
  verified boolean default false,
  sort_order int default 0
);

create table if not exists unknown_marketing.inquiries (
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

create table if not exists unknown_marketing.jobs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  department text default '',
  location text default '',
  type text default '',
  description text default '',
  open boolean default true
);

create table if not exists unknown_marketing.cms_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz default now()
);

insert into unknown_marketing.cms_settings (key, value)
values
  ('home', '{
    "heroEyebrow":"","heroLine1":"","heroLine2":"","heroSub":"","heroImage":"","heroImageMobile":"",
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

-- Lead tracking, staff accounts and history. Safe to run again on an existing database.
alter table unknown_marketing.inquiries add column if not exists status text default 'new';
alter table unknown_marketing.inquiries add column if not exists assignee text not null default '';
alter table unknown_marketing.inquiries add column if not exists notes text not null default '';
alter table unknown_marketing.inquiries add column if not exists follow_up date;

create table if not exists unknown_marketing.admin_users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text unique not null,
  role text not null default 'editor',
  password_hash text not null,
  active boolean not null default true,
  created_at timestamptz default now()
);

create table if not exists unknown_marketing.activity_log (
  id uuid primary key default gen_random_uuid(),
  at timestamptz not null default now(),
  who text not null default '',
  action text not null default '',
  detail text not null default ''
);
