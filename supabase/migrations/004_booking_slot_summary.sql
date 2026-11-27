-- One row per booked game/date/slot for a tidy Supabase Table Editor view.
-- Keep phone numbers out of this summary; detailed member records remain in `members`.
create or replace view public.booking_slot_summary as
select
  t.game,
  t.event_date,
  t.slot_number,
  t.slot_index,
  t.team_name,
  t.team_type,
  t.open_to_joiners,
  count(m.id)::integer as people_joined,
  case when t.game = 'mafia' then 7 else 3 end::integer as capacity,
  string_agg(m.name, ', ' order by m.position) as people
from public.teams t
left join public.members m on m.team_id = t.id
group by
  t.id,
  t.game,
  t.event_date,
  t.slot_number,
  t.slot_index,
  t.team_name,
  t.team_type,
  t.open_to_joiners
order by t.event_date, t.game, t.slot_number;

comment on view public.booking_slot_summary is
  'One row per booked game/date/slot, with joined people grouped for easy reading.';

revoke all on public.booking_slot_summary from anon, authenticated;
