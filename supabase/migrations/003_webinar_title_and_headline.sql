-- Rename stored webinar titles and replace stale landing headline copy.
-- Do not run this against production until Abel approves.
-- Preview and production may share the same Supabase project.

update webinar_sessions
set title = 'Day Trading for Faith-Driven Individuals',
    updated_at = now()
where title = 'The Trading Independence Masterclass';

update app_settings
set value = value
  || jsonb_build_object(
    'webinarTitle', 'Day Trading for Faith-Driven Individuals',
    'heroTitle', 'There''s a Better Way to Approach Day Trading',
    'heroAccent', 'for Faith-Driven Individuals'
  ),
  updated_at = now()
where key = 'published_content'
  and (
    value->>'webinarTitle' = 'The Trading Independence Masterclass'
    or value->>'heroTitle' in (
      'A Structured Approach to Day Trading',
      'A Better Approach to Day Trading',
      'Learn A Better Approach to Day Trading'
    )
    or value->>'heroAccent' in (
      'for Adults With Real Responsibilities.',
      'for Adults With Real Responsibilities'
    )
  );
