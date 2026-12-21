create table if not exists public.website_visit_events (
  id uuid primary key default gen_random_uuid(),
  visitor_hash text not null,
  session_hash text not null,
  pathname text not null,
  page_title text,
  referrer_host text,
  visited_at timestamptz not null default now(),
  date_key date not null default current_date
);

create index if not exists idx_website_visit_events_visited_at
  on public.website_visit_events (visited_at desc);
create index if not exists idx_website_visit_events_date_key
  on public.website_visit_events (date_key);
create unique index if not exists ux_website_visit_events_session_path
  on public.website_visit_events (session_hash, pathname, visited_at);

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid null references auth.users(id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  user_agent text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (endpoint)
);

create index if not exists idx_push_subscriptions_user_active
  on public.push_subscriptions (user_id, is_active);

alter table public.website_visit_events enable row level security;
alter table public.push_subscriptions enable row level security;

drop policy if exists "Service role manages website analytics" on public.website_visit_events;
create policy "Service role manages website analytics"
  on public.website_visit_events for all
  to service_role
  using (true)
  with check (true);

drop policy if exists "Users manage their push subscriptions" on public.push_subscriptions;
create policy "Users manage their push subscriptions"
  on public.push_subscriptions for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
