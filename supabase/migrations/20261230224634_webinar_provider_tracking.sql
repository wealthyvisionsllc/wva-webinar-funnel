-- Private provider association and verified attendance signals, isolated by registration.
create table if not exists public.webinar_provider_registrations (
  registration_id uuid primary key references public.webinar_registrations(id) on delete cascade,
  webinar_session_id uuid not null references public.webinar_sessions(id),
  provider text not null check (provider = 'zoom'),
  provider_event_id text not null,
  occurrence_id text,
  registrant_id text not null,
  join_url text not null,
  created_at timestamptz not null default now(),
  unique (webinar_session_id, registrant_id)
);
create index if not exists provider_registration_lookup_idx on public.webinar_provider_registrations(provider_event_id,registrant_id);
alter table public.webinar_provider_registrations enable row level security;
revoke all on public.webinar_provider_registrations from anon, authenticated;
grant select,insert,update,delete on public.webinar_provider_registrations to service_role;
-- New Supabase projects can require explicit grants for Data API access.
revoke all on public.contacts, public.webinar_sessions, public.webinar_registrations, public.orders, public.product_entitlements, public.funnel_events, public.scheduled_communications, public.integration_events, public.app_settings, public.rate_limits from anon, authenticated;
grant select,insert,update,delete on public.contacts, public.webinar_sessions, public.webinar_registrations, public.orders, public.product_entitlements, public.funnel_events, public.scheduled_communications, public.integration_events, public.app_settings, public.rate_limits to service_role;
