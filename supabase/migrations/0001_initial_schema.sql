-- ApplyFlow Initial Database Schema & Row Level Security
-- Run this migration in your Supabase SQL Editor or via Supabase CLI.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Utility trigger function for updated_at
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 1. Profiles
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  target_role text,
  experience_level text check (
    experience_level is null
    or experience_level in ('Student', 'Fresh Graduate', 'Early Career', 'Experienced')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "Users can delete own profile" on public.profiles;
create policy "Users can delete own profile"
  on public.profiles for delete
  using (auth.uid() = id);

-- Auto-create profile when a user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- 2. Resumes
-- ---------------------------------------------------------------------------
create table if not exists public.resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  role_category text not null default 'General',
  file_name text not null,
  file_path text not null,
  file_size integer not null check (file_size > 0 and file_size <= 5242880),
  mime_type text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_resumes_user_id on public.resumes(user_id, created_at desc);

drop trigger if exists trg_resumes_updated_at on public.resumes;
create trigger trg_resumes_updated_at
  before update on public.resumes
  for each row execute function public.set_updated_at();

alter table public.resumes enable row level security;

drop policy if exists "Users can view own resumes" on public.resumes;
create policy "Users can view own resumes"
  on public.resumes for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own resumes" on public.resumes;
create policy "Users can insert own resumes"
  on public.resumes for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own resumes" on public.resumes;
create policy "Users can update own resumes"
  on public.resumes for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own resumes" on public.resumes;
create policy "Users can delete own resumes"
  on public.resumes for delete
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 3. Applications
-- ---------------------------------------------------------------------------
create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  company text not null,
  job_title text not null,
  status text not null default 'Saved' check (
    status in (
      'Saved',
      'Applied',
      'Under Review',
      'Assessment',
      'Interview',
      'Offer',
      'Rejected',
      'Withdrawn'
    )
  ),
  job_url text,
  job_description text,
  platform text not null default 'Company Website',
  location text,
  work_mode text check (work_mode is null or work_mode in ('Remote', 'Hybrid', 'On-site')),
  salary_range text,
  applied_date date,
  next_follow_up_date date,
  recruiter_name text,
  recruiter_email text,
  recruiter_phone text,
  notes text,
  resume_id uuid references public.resumes(id) on delete set null,
  position_order integer not null default 0,
  source text not null default 'manual' check (source in ('manual', 'extension')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_applications_user_status on public.applications(user_id, status);
create index if not exists idx_applications_user_created on public.applications(user_id, created_at desc);
create index if not exists idx_applications_user_applied on public.applications(user_id, applied_date desc);

drop trigger if exists trg_applications_updated_at on public.applications;
create trigger trg_applications_updated_at
  before update on public.applications
  for each row execute function public.set_updated_at();

alter table public.applications enable row level security;

drop policy if exists "Users can view own applications" on public.applications;
create policy "Users can view own applications"
  on public.applications for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own applications" on public.applications;
create policy "Users can insert own applications"
  on public.applications for insert
  with check (
    auth.uid() = user_id
    and (
      resume_id is null
      or exists (
        select 1 from public.resumes r
        where r.id = resume_id and r.user_id = auth.uid()
      )
    )
  );

drop policy if exists "Users can update own applications" on public.applications;
create policy "Users can update own applications"
  on public.applications for update
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and (
      resume_id is null
      or exists (
        select 1 from public.resumes r
        where r.id = resume_id and r.user_id = auth.uid()
      )
    )
  );

drop policy if exists "Users can delete own applications" on public.applications;
create policy "Users can delete own applications"
  on public.applications for delete
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 4. Application Activity Events
-- ---------------------------------------------------------------------------
create table if not exists public.application_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  application_id uuid not null references public.applications(id) on delete cascade,
  event_type text not null,
  from_status text,
  to_status text,
  summary text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_app_events_user_created on public.application_events(user_id, created_at desc);
create index if not exists idx_app_events_app_id on public.application_events(application_id, created_at desc);

alter table public.application_events enable row level security;

drop policy if exists "Users can view own application events" on public.application_events;
create policy "Users can view own application events"
  on public.application_events for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own application events" on public.application_events;
create policy "Users can insert own application events"
  on public.application_events for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.applications a
      where a.id = application_id and a.user_id = auth.uid()
    )
  );

drop policy if exists "Users can delete own application events" on public.application_events;
create policy "Users can delete own application events"
  on public.application_events for delete
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 5. Follow-Ups
-- ---------------------------------------------------------------------------
create table if not exists public.follow_ups (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  application_id uuid not null references public.applications(id) on delete cascade,
  title text not null,
  due_date date not null,
  notes text,
  completed boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_follow_ups_user_due on public.follow_ups(user_id, completed, due_date asc);
create index if not exists idx_follow_ups_app_id on public.follow_ups(application_id);

drop trigger if exists trg_follow_ups_updated_at on public.follow_ups;
create trigger trg_follow_ups_updated_at
  before update on public.follow_ups
  for each row execute function public.set_updated_at();

alter table public.follow_ups enable row level security;

drop policy if exists "Users can view own follow ups" on public.follow_ups;
create policy "Users can view own follow ups"
  on public.follow_ups for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own follow ups" on public.follow_ups;
create policy "Users can insert own follow ups"
  on public.follow_ups for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.applications a
      where a.id = application_id and a.user_id = auth.uid()
    )
  );

drop policy if exists "Users can update own follow ups" on public.follow_ups;
create policy "Users can update own follow ups"
  on public.follow_ups for update
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.applications a
      where a.id = application_id and a.user_id = auth.uid()
    )
  );

drop policy if exists "Users can delete own follow ups" on public.follow_ups;
create policy "Users can delete own follow ups"
  on public.follow_ups for delete
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 6. Integration Tokens (Future Browser Extension API)
-- ---------------------------------------------------------------------------
create table if not exists public.integration_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  token_hash text not null unique,
  token_prefix text not null,
  last_used_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_integration_tokens_user on public.integration_tokens(user_id, created_at desc);

alter table public.integration_tokens enable row level security;

drop policy if exists "Users can view own integration tokens" on public.integration_tokens;
create policy "Users can view own integration tokens"
  on public.integration_tokens for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own integration tokens" on public.integration_tokens;
create policy "Users can insert own integration tokens"
  on public.integration_tokens for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own integration tokens" on public.integration_tokens;
create policy "Users can update own integration tokens"
  on public.integration_tokens for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own integration tokens" on public.integration_tokens;
create policy "Users can delete own integration tokens"
  on public.integration_tokens for delete
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 7. Private Storage Bucket for Resumes
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'resumes',
  'resumes',
  false,
  5242880,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
on conflict (id) do update set
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Users can upload own resumes to storage" on storage.objects;
create policy "Users can upload own resumes to storage"
  on storage.objects for insert
  with check (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can view own resumes in storage" on storage.objects;
create policy "Users can view own resumes in storage"
  on storage.objects for select
  using (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can update own resumes in storage" on storage.objects;
create policy "Users can update own resumes in storage"
  on storage.objects for update
  using (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can delete own resumes in storage" on storage.objects;
create policy "Users can delete own resumes in storage"
  on storage.objects for delete
  using (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ---------------------------------------------------------------------------
-- 8. Schema & Table Grants (required alongside RLS policies)
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated, service_role;

grant select, insert, update, delete on
  public.profiles,
  public.resumes,
  public.applications,
  public.application_events,
  public.follow_ups,
  public.integration_tokens
to authenticated, service_role;

grant usage, select on all sequences in schema public to authenticated, service_role;
