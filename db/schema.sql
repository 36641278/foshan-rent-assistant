-- V3.2 建议后端最小 schema（PostgreSQL/PostGIS 简化版）
create table users (
  id bigserial primary key,
  phone varchar(20) unique not null,
  name varchar(50),
  role varchar(20) not null default 'tenant', -- tenant/landlord/agent/admin
  status varchar(20) not null default 'active',
  created_at timestamptz not null default now()
);

create table listings (
  id bigserial primary key,
  landlord_id bigint references users(id),
  title varchar(120) not null,
  district varchar(30) not null,
  zone varchar(50),
  community varchar(80) not null,
  addr varchar(255),
  location geography(point,4326),
  rent_type varchar(20) not null,             -- whole/shared/short
  price numeric(10,2) not null,
  deposit numeric(10,2),
  area numeric(8,2),
  layout varchar(30),
  floor varchar(30),
  orientation varchar(10),
  metro_distance int,
  tags text[] default '{}',
  status varchar(20) not null default 'pending', -- pending/approved/rented/offline
  source varchar(30) not null default 'manual',  -- manual/import/Wellcee/agent
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table appointments (
  id bigserial primary key,
  listing_id bigint references listings(id),
  tenant_id bigint references users(id),
  visit_at timestamptz not null,
  contact_name varchar(50),
  contact_phone varchar(20),
  note text,
  status varchar(20) not null default 'pending', -- pending/confirmed/done/cancelled
  created_at timestamptz not null default now()
);

create table reports (
  id bigserial primary key,
  target_type varchar(20) not null, -- listing/user/appointment
  target_id bigint not null,
  reporter_id bigint references users(id),
  reason varchar(50) not null,
  detail text,
  status varchar(20) not null default 'open',
  created_at timestamptz not null default now()
);

create index idx_listings_geo on listings using gist(location);
create index idx_listings_filter on listings(district, zone, rent_type, status, price);
create index idx_appointments_tenant on appointments(tenant_id, visit_at);
