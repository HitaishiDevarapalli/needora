-- ============================================================================
-- NEEDORA ADMIN DASHBOARD RBAC, EVENTS, MATCHING & AGREEMENTS MIGRATION
-- Extends existing Needora schema without duplicating core tables.
-- ============================================================================

create table if not exists public.local_events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null,
  description text,
  banner_url text,
  venue text not null,
  city text not null,
  offer_tag text,
  start_date timestamptz not null,
  end_date timestamptz not null,
  status text not null default 'published' check (status in ('draft', 'published', 'archived')),
  engagement_count int not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.provider_matches (
  id uuid primary key default gen_random_uuid(),
  enquiry_ref text,
  customer_id uuid,
  customer_name text not null,
  city text not null,
  locality text,
  category_slug text not null,
  requirement text not null,
  required_skills text[] not null default '{}',
  matched_provider_id uuid,
  matched_provider_name text,
  distance_km double precision,
  availability_status text not null default 'available',
  match_status text not null default 'pending' check (match_status in ('pending', 'matched', 'accepted', 'failed')),
  failure_reason text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.service_agreements (
  id uuid primary key default gen_random_uuid(),
  match_id uuid references public.provider_matches(id) on delete set null,
  customer_id uuid,
  customer_name text not null,
  provider_id uuid,
  provider_name text not null,
  service_title text not null,
  scope_summary text not null,
  agreement_status text not null default 'pending' check (agreement_status in ('pending', 'confirmed', 'completed', 'cancelled')),
  customer_signed boolean not null default false,
  provider_signed boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- Enable Row Level Security
alter table public.local_events enable row level security;
alter table public.provider_matches enable row level security;
alter table public.service_agreements enable row level security;

-- Helper for granular Admin Roles
create or replace function public.has_admin_role(allowed_roles text[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.roles r on r.id = ur.role_id
    where ur.user_id = auth.uid()
      and r.name = any(allowed_roles)
  );
$$;

-- Published events are publicly visible; full event management restricted to Super Admin / Admin / Content Manager
create policy "local_events_public_read"
  on public.local_events for select
  using (status = 'published' or public.has_admin_role(array['super_admin', 'admin', 'content_manager']));

create policy "local_events_admin_write"
  on public.local_events for all
  using (public.has_admin_role(array['super_admin', 'admin', 'content_manager']));

-- Matching & Agreements restricted to Super Admin / Admin / Moderator or involved customer
create policy "provider_matches_rbac_read"
  on public.provider_matches for select
  using (customer_id = auth.uid() or public.has_admin_role(array['super_admin', 'admin', 'moderator']));

create policy "provider_matches_rbac_write"
  on public.provider_matches for all
  using (public.has_admin_role(array['super_admin', 'admin', 'moderator']));

create policy "service_agreements_rbac_read"
  on public.service_agreements for select
  using (customer_id = auth.uid() or provider_id = auth.uid() or public.has_admin_role(array['super_admin', 'admin', 'moderator']));

create policy "service_agreements_rbac_write"
  on public.service_agreements for all
  using (public.has_admin_role(array['super_admin', 'admin']));
