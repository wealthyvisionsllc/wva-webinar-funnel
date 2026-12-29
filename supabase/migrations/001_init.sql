-- Wealthy Visions Academy evergreen webinar funnel
-- Public users must never read contacts, registrations, orders, or communications.

create extension if not exists pgcrypto;

create table if not exists contacts (
  id uuid primary key default gen_random_uuid(),
  first_name text not null,
  email text not null,
  normalized_email text not null unique,
  phone text,
  email_marketing_consent boolean not null default false,
  sms_marketing_consent boolean not null default false,
  consent_timestamp timestamptz,
  consent_text_version text,
  original_source text,
  original_utm_source text,
  original_utm_medium text,
  original_utm_campaign text,
  original_utm_content text,
  original_utm_term text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists webinar_sessions (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  scheduled_start_at timestamptz not null,
  timezone text not null default 'America/New_York',
  duration_minutes integer not null default 90,
  registration_opens_at timestamptz,
  registration_closes_at timestamptz,
  status text not null default 'scheduled',
  capacity integer,
  provider text,
  provider_event_id text,
  secure_access_configuration jsonb,
  replay_enabled boolean not null default false,
  replay_url text,
  replay_expires_at timestamptz,
  override_kind text not null default 'none',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint webinar_sessions_status_check check (
    status in ('scheduled', 'registration_open', 'registration_closed', 'live', 'completed', 'canceled')
  )
);

create unique index if not exists webinar_sessions_default_start_idx
  on webinar_sessions (scheduled_start_at)
  where override_kind = 'none';

create table if not exists webinar_registrations (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid not null references contacts(id) on delete cascade,
  webinar_session_id uuid not null references webinar_sessions(id),
  confirmation_token_hash text not null unique,
  registered_at timestamptz not null default now(),
  registration_status text not null default 'registered',
  attendance_status text not null default 'unknown',
  confirmation_email_status text not null default 'pending',
  calendar_action_status text,
  special_offer_status text not null default 'unseen',
  application_status text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_content text,
  utm_term text,
  landing_page text,
  referrer text,
  click_identifiers jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (contact_id, webinar_session_id)
);

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid not null references contacts(id),
  webinar_registration_id uuid references webinar_registrations(id),
  product_id text not null,
  payment_provider text not null,
  provider_order_id text,
  currency text not null default 'USD',
  gross_amount integer not null,
  refunded_amount integer not null default 0,
  payment_status text not null default 'pending',
  fulfillment_status text not null default 'unfulfilled',
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists orders_provider_order_idx
  on orders (payment_provider, provider_order_id)
  where provider_order_id is not null;

create table if not exists product_entitlements (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid not null references contacts(id) on delete cascade,
  product_id text not null,
  provider_entitlement_id text,
  access_status text not null default 'pending',
  granted_at timestamptz,
  revoked_at timestamptz,
  unique (contact_id, product_id)
);

create table if not exists funnel_events (
  id uuid primary key default gen_random_uuid(),
  event_name text not null,
  anonymous_session_id text,
  contact_id uuid references contacts(id),
  webinar_registration_id uuid references webinar_registrations(id),
  event_id text not null unique,
  metadata jsonb,
  created_at timestamptz not null default now()
);

create table if not exists scheduled_communications (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid not null references contacts(id) on delete cascade,
  webinar_registration_id uuid not null references webinar_registrations(id) on delete cascade,
  channel text not null,
  message_type text not null,
  scheduled_at timestamptz not null,
  status text not null default 'pending',
  provider_message_id text,
  attempt_count integer not null default 0,
  sent_at timestamptz,
  failure_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (webinar_registration_id, channel, message_type)
);

create table if not exists integration_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  provider_event_id text not null,
  event_type text not null,
  processing_status text not null default 'received',
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  failure_reason text,
  unique (provider, provider_event_id)
);

create table if not exists app_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists rate_limits (
  key text primary key,
  count integer not null default 0,
  window_started_at timestamptz not null default now()
);

create index if not exists webinar_registrations_session_idx on webinar_registrations (webinar_session_id);
create index if not exists webinar_registrations_registered_idx on webinar_registrations (registered_at desc);
create index if not exists contacts_created_idx on contacts (created_at desc);
create index if not exists funnel_events_name_idx on funnel_events (event_name, created_at desc);
create index if not exists scheduled_communications_due_idx on scheduled_communications (status, scheduled_at);
create index if not exists orders_paid_idx on orders (payment_status, paid_at desc);

alter table contacts enable row level security;
alter table webinar_sessions enable row level security;
alter table webinar_registrations enable row level security;
alter table orders enable row level security;
alter table product_entitlements enable row level security;
alter table funnel_events enable row level security;
alter table scheduled_communications enable row level security;
alter table integration_events enable row level security;
alter table app_settings enable row level security;
alter table rate_limits enable row level security;

-- No anon/authenticated policies. Service role is used only on the server.
