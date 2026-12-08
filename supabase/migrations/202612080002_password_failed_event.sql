-- Allow recording password_failed attempts in letter_events for cross-isolate rate limiting
alter table public.letter_events
  drop constraint if exists letter_events_event_type_check;

alter table public.letter_events
  add constraint letter_events_event_type_check
  check (
    event_type in (
      'letter_published',
      'letter_opened',
      'envelope_opened',
      'letter_viewed',
      'audio_played',
      'password_failed'
    )
  );
