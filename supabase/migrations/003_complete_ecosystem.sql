-- ============================================================================
-- NEEDORA ECOSYSTEM MIGRATION: PARTNER TYPES, GOOGLE MAPS COORDINATES,
-- PRODUCT VARIANTS, CARTS, ORDERS, STOCK TRANSACTIONS & STRICT RLS
-- Extends existing tables cleanly without duplication.
-- ============================================================================

alter table if exists public.users
  add column if not exists deleted_at timestamptz;

alter table if exists public.businesses
  add column if not exists business_type text not null default 'retailer',
  add column if not exists kyc_status text not null default 'pending',
  add column if not exists deleted_at timestamptz;

alter table if exists public.products
  add column if not exists brand text,
  add column if not exists model_name text,
  add column if not exists category_slug text,
  add column if not exists original_price double precision,
  add column if not exists stock_quantity int not null default 25,
  add column if not exists listing_status text not null default 'published',
  add column if not exists deleted_at timestamptz;

alter table if exists public.services
  add column if not exists skills text[] not null default '{}',
  add column if not exists working_hours text,
  add column if not exists deleted_at timestamptz;

create table if not exists public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  label text not null default 'Home',
  address text not null,
  locality text,
  city text not null,
  pincode text not null,
  latitude double precision,
  longitude double precision,
  is_default boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  name text not null,
  sku text,
  price_delta double precision not null default 0,
  stock_quantity int not null default 10,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.users(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  variant_id uuid references public.product_variants(id) on delete set null,
  quantity int not null default 1 check (quantity > 0),
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_id uuid not null references public.users(id) on delete cascade,
  business_id uuid not null references public.businesses(id) on delete cascade,
  customer_name text not null,
  customer_phone text not null,
  delivery_address text not null,
  city text not null,
  latitude double precision,
  longitude double precision,
  subtotal double precision not null,
  total_amount double precision not null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected', 'packed', 'out_for_delivery', 'delivered', 'cancelled')),
  cancellation_reason text,
  deleted_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name text not null,
  variant_name text,
  unit_price double precision not null,
  quantity int not null check (quantity > 0)
);

create table if not exists public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  previous_status text,
  new_status text not null,
  changed_by_id uuid,
  note text,
  created_at timestamptz not null default timezone('utc', now())
);

-- Indexes for fast geospatial, storefront, and order queries
create index if not exists idx_customer_addresses_user on public.customer_addresses(user_id);
create index if not exists idx_product_variants_product on public.product_variants(product_id);
create index if not exists idx_orders_customer on public.orders(customer_id);
create index if not exists idx_orders_business on public.orders(business_id);
create index if not exists idx_orders_status on public.orders(status);

-- Strict Row Level Security (RLS)
alter table public.customer_addresses enable row level security;
alter table public.product_variants enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_history enable row level security;

-- Addresses & Carts strictly scoped to owner
create policy "addresses_owner_only"
  on public.customer_addresses for all
  using (user_id = auth.uid() or public.has_admin_role(array['super_admin', 'admin']));

create policy "carts_owner_only"
  on public.carts for all
  using (user_id = auth.uid());

create policy "cart_items_owner_only"
  on public.cart_items for all
  using (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid()));

-- Variants visible when parent product is published; writable only by owning retailer or admin
create policy "variants_public_or_owner"
  on public.product_variants for select
  using (
    exists (
      select 1 from public.products p
      join public.businesses b on b.id = p.business_id
      where p.id = product_id
        and ((p.listing_status = 'published' and b.status = 'active' and b.verified = true)
             or b.owner_id = auth.uid()
             or public.has_admin_role(array['super_admin', 'admin', 'moderator']))
    )
  );

create policy "variants_owner_write"
  on public.product_variants for all
  using (
    exists (
      select 1 from public.products p
      join public.businesses b on b.id = p.business_id
      where p.id = product_id and (b.owner_id = auth.uid() or public.has_admin_role(array['super_admin', 'admin']))
    )
  );

-- Orders scoped strictly to ordering Customer, owning Retailer, or Admin
create policy "orders_rbac_read"
  on public.orders for select
  using (
    customer_id = auth.uid()
    or exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid())
    or public.has_admin_role(array['super_admin', 'admin', 'moderator'])
  );

create policy "orders_customer_create"
  on public.orders for insert
  with check (customer_id = auth.uid());

create policy "orders_owner_or_retailer_update"
  on public.orders for update
  using (
    customer_id = auth.uid()
    or exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid())
    or public.has_admin_role(array['super_admin', 'admin', 'moderator'])
  );

create policy "order_items_rbac_read"
  on public.order_items for select
  using (
    exists (
      select 1 from public.orders o
      left join public.businesses b on b.id = o.business_id
      where o.id = order_id
        and (o.customer_id = auth.uid() or b.owner_id = auth.uid() or public.has_admin_role(array['super_admin', 'admin', 'moderator']))
    )
  );
