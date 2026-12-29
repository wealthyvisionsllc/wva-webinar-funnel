-- Integration fields for Zoom, Close, ActiveCampaign, attendance, and replay staging.

alter table contacts add column if not exists close_lead_id text;
alter table contacts add column if not exists ac_contact_id text;
alter table contacts add column if not exists unsubscribed_at timestamptz;
alter table contacts add column if not exists email_suppressed boolean not null default false;

alter table webinar_sessions add column if not exists zoom_meeting_id text;
alter table webinar_sessions add column if not exists zoom_occurrence_id text;
alter table webinar_sessions add column if not exists offer_at_minutes integer;
alter table webinar_sessions add column if not exists replay_published boolean not null default false;
alter table webinar_sessions add column if not exists replay_share_url text;
alter table webinar_sessions add column if not exists replay_passcode text;
alter table webinar_sessions add column if not exists replay_ready_at timestamptz;

alter table webinar_registrations add column if not exists zoom_registrant_id text;
alter table webinar_registrations add column if not exists zoom_join_url text;
alter table webinar_registrations add column if not exists crm_sync_status text not null default 'pending';
alter table webinar_registrations add column if not exists crm_sync_error text;
alter table webinar_registrations add column if not exists ac_sync_status text not null default 'pending';
alter table webinar_registrations add column if not exists zoom_sync_status text not null default 'pending';
alter table webinar_registrations add column if not exists watch_minutes integer not null default 0;
alter table webinar_registrations add column if not exists reached_offer boolean not null default false;
alter table webinar_registrations add column if not exists last_join_at timestamptz;
alter table webinar_registrations add column if not exists last_leave_at timestamptz;

create table if not exists attendance_intervals (
  id uuid primary key default gen_random_uuid(),
  webinar_registration_id uuid not null references webinar_registrations(id) on delete cascade,
  webinar_session_id uuid not null references webinar_sessions(id),
  join_at timestamptz not null,
  leave_at timestamptz,
  source_event_id text,
  created_at timestamptz not null default now(),
  unique (webinar_registration_id, source_event_id)
);

create index if not exists attendance_intervals_registration_idx
  on attendance_intervals (webinar_registration_id, join_at);

alter table attendance_intervals enable row level security;
