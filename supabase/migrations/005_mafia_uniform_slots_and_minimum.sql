-- Make Mafia use consistent 40-minute starts on both event days and require
-- preformed Mafia teams to register at least 6 of the 7 available players.
-- The existing Nov 28 1:00 PM booking (slot_index 1) moves to 1:20 PM (index 2).

begin;

-- Align Nov 28 with Nov 29: noon, 12:40, 1:20, ... 4:40.
create or replace function get_slot_start_ist(p_game text, p_event_date date, p_slot_index smallint)
returns timestamptz
language plpgsql
immutable
as $$
declare
  v_start time;
begin
  if p_game = 'prison_escape' then
    v_start := time '12:00' + p_slot_index * interval '1 hour';
  elsif p_game = 'mafia' and p_event_date in (date '2026-11-28', date '2026-11-29') then
    v_start := (array[
      time '12:00', time '12:40', time '13:20', time '14:00',
      time '14:40', time '15:20', time '16:00', time '16:40'
    ])[p_slot_index + 1];
  end if;
  if v_start is null then return null; end if;
  return (p_event_date::text || ' ' || to_char(v_start, 'HH24:MI:SS') || '+05:30')::timestamptz;
end;
$$;

alter table teams drop constraint if exists teams_slot_index_check;
alter table teams add constraint teams_slot_index_check check (
  (game = 'mafia' and event_date in (date '2026-11-28', date '2026-11-29') and slot_index between 0 and 7)
  or (game = 'prison_escape' and slot_index between 0 and 5)
);
alter table blocked_slots drop constraint if exists blocked_slots_slot_index_check;
alter table blocked_slots add constraint blocked_slots_slot_index_check check (
  (game = 'mafia' and event_date in (date '2026-11-28', date '2026-11-29') and slot_index between 0 and 7)
  or (game = 'prison_escape' and slot_index between 0 and 5)
);

-- Keep the existing booking and its booking code, but move its slot from 1:00 to 1:20.
-- Defer the composite FK while both sides of the denormalized relationship are updated.
alter table members drop constraint if exists members_team_id_game_event_date_slot_index_fkey;
alter table members add constraint members_team_id_game_event_date_slot_index_fkey
  foreign key (team_id, game, event_date, slot_index)
  references teams (id, game, event_date, slot_index)
  on delete cascade deferrable initially deferred;

update teams
set slot_index = 2
where game = 'mafia' and event_date = date '2026-11-28' and slot_index = 1;
update members
set slot_index = 2
where game = 'mafia' and event_date = date '2026-11-28' and slot_index = 1;
update blocked_slots
set slot_index = 2
where game = 'mafia' and event_date = date '2026-11-28' and slot_index = 1;

-- Update the existing RPC definitions without changing their other behavior.
do $$
declare
  v_definition text;
  v_old text;
  v_new text;
begin
  v_definition := pg_get_functiondef(
    'public.create_preformed_team(text,date,smallint,text,text,text,text[],boolean,timestamp with time zone)'::regprocedure
  );
  v_old := 'p_event_date = date ''2026-11-28'' then 6';
  v_new := 'p_event_date = date ''2026-11-28'' then 7';
  if position(v_old in v_definition) = 0 then
    raise exception 'Could not find Nov 28 slot limit in create_preformed_team';
  end if;
  v_definition := replace(v_definition, v_old, v_new);

  v_old := 'if v_total_size < 2 or v_total_size > v_max_size then';
  v_new := 'if v_total_size < (case when p_game = ''mafia'' then 6 else 2 end) or v_total_size > v_max_size then';
  if position(v_old in v_definition) = 0 then
    raise exception 'Could not find minimum team size check in create_preformed_team';
  end if;
  v_definition := replace(v_definition, v_old, v_new);
  v_old := '''Invalid team size''';
  v_new := '''Mafia teams need 6-7 players; Prison Escape teams need 2-3 players''';
  v_definition := replace(v_definition, v_old, v_new);
  execute v_definition;

  v_definition := pg_get_functiondef(
    'public.join_open_team(text,date,smallint,text,text,timestamp with time zone)'::regprocedure
  );
  v_old := 'p_event_date = date ''2026-11-28'' then 6';
  v_new := 'p_event_date = date ''2026-11-28'' then 7';
  if position(v_old in v_definition) = 0 then
    raise exception 'Could not find Nov 28 slot limit in join_open_team';
  end if;
  v_definition := replace(v_definition, v_old, v_new);
  execute v_definition;
end;
$$;

commit;
