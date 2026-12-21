alter table if exists public.retailer_profiles
  add column if not exists business_hours jsonb,
  add column if not exists temporarily_closed boolean not null default false;

comment on column public.retailer_profiles.business_hours is
  'Weekly opening hours keyed by day index 0 (Sunday) through 6 (Saturday).';
