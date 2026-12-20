-- Copperkettle Coffee Club (FICTIONAL) — database schema.
-- Run this first in Supabase: SQL Editor > New query > paste > Run.

create table if not exists customers (
  id               text primary key,              -- e.g. C-1001
  first_name       text not null,
  last_name        text not null,
  email            text not null unique,
  phone            text,
  country          text not null check (country in ('US','CA')),
  city             text,
  is_copper_club   boolean not null default false,
  copper_club_renews_on date,
  beans_balance    integer not null default 0,
  store_credit_cents integer not null default 0,
  created_at       timestamptz not null default now()
);

create table if not exists subscriptions (
  id               text primary key,              -- e.g. SUB-20417
  customer_id      text not null references customers(id) on delete cascade,
  plan             text not null check (plan in ('Starter','Explorer','Roaster''s Choice')),
  coffee           text not null,
  grind            text not null,
  frequency_weeks  integer not null check (frequency_weeks in (1,2,4)),
  status           text not null check (status in ('active','paused','on_hold','cancelled')),
  next_renewal_on  date,
  paused_until     date,
  skips_in_a_row   integer not null default 0,
  price_cents      integer not null,
  created_at       timestamptz not null default now()
);

create table if not exists orders (
  id               text primary key,              -- e.g. CK-100245
  customer_id      text not null references customers(id) on delete cascade,
  subscription_id  text references subscriptions(id),
  kind             text not null check (kind in ('shop','subscription')),
  status           text not null check (status in ('Placed','Roasting','Packed','Shipped','Delivered','Cancelled','Refunded')),
  placed_on        date not null,
  shipping_method  text not null,
  carrier          text not null default 'ParcelPath',
  tracking_number  text,
  estimated_delivery_on date,
  delivered_on     date,
  total_cents      integer not null,
  ship_to          text not null
);

create table if not exists order_items (
  id          bigserial primary key,
  order_id    text not null references orders(id) on delete cascade,
  name        text not null,
  quantity    integer not null,
  price_cents integer not null
);

create table if not exists refunds (
  id           text primary key,                 -- e.g. RF-5001
  order_id     text not null references orders(id) on delete cascade,
  amount_cents integer not null,
  reason       text not null,
  status       text not null check (status in ('requested','issued','declined')),
  created_at   timestamptz not null default now(),
  issued_on    date
);

create table if not exists support_tickets (
  id           bigserial primary key,
  customer_id  text references customers(id),
  email        text,
  subject      text not null,
  summary      text not null,
  source       text not null default 'ada',
  status       text not null default 'open' check (status in ('open','pending','solved')),
  created_at   timestamptz not null default now()
);

-- Lock the tables: only the server (service role key, used by the /api routes) can read or write.
alter table customers       enable row level security;
alter table subscriptions   enable row level security;
alter table orders          enable row level security;
alter table order_items     enable row level security;
alter table refunds         enable row level security;
alter table support_tickets enable row level security;
