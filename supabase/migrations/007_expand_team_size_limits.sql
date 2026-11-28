-- Expand team capacities for both games while preserving Mafia's 6-player minimum
-- and Prison Escape's 2-player minimum.
begin;

-- Update the database seat guard so team positions can use the new capacities.
do $$
declare
  v_constraint text;
begin
  select c.conname into v_constraint
  from pg_constraint c
  where c.conrelid = 'public.members'::regclass
    and c.contype = 'c'
    and pg_get_constraintdef(c.oid) like '%position%'
    and pg_get_constraintdef(c.oid) like '%7%'
    and pg_get_constraintdef(c.oid) like '%3%'
  limit 1;

  if v_constraint is null then
    raise exception 'Could not find the existing members game capacity constraint';
  end if;

  execute format('alter table public.members drop constraint %I', v_constraint);
  alter table public.members add constraint members_game_position_capacity_check check (
    (game = 'mafia' and position between 1 and 11) or
    (game = 'prison_escape' and position between 1 and 9)
  );
end;
$$;

-- Keep the booking result and admin summary capacities in sync with the limits.
create or replace function public.get_team_booking_json(p_team_id uuid)
returns jsonb
language sql
stable
as $$
  select jsonb_build_object(
    'code', t.booking_code,
    'game', t.game,
    'date', to_char(t.event_date, 'YYYY-MM-DD'),
    'slotIndex', t.slot_index,
    'teamType', t.team_type,
    'teamName', t.team_name,
    'openToJoiners', t.open_to_joiners,
    'filled', (select count(*)::int from public.members m where m.team_id = t.id),
    'max', case when t.game = 'mafia' then 11 else 9 end
  )
  from public.teams t
  where t.id = p_team_id;
$$;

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
  case when t.game = 'mafia' then 11 else 9 end::integer as capacity,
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

-- Change existing RPC definitions in place, preserving their security attributes
-- and the other schedule/booking logic added by earlier migrations.
do $$
declare
  v_definition text;
  v_old text;
  v_new text;
begin
  v_definition := pg_get_functiondef(
    'public.create_preformed_team(text,date,smallint,text,text,text,text[],boolean,timestamp with time zone)'::regprocedure
  );
  v_old := 'v_max_size := case when p_game = ''mafia'' then 7 else 3 end;';
  v_new := 'v_max_size := case when p_game = ''mafia'' then 11 else 9 end;';
  if position(v_old in v_definition) = 0 then
    raise exception 'Could not find team capacity in create_preformed_team';
  end if;
  v_definition := replace(v_definition, v_old, v_new);

  v_old := 'if v_total_size < (case when p_game = ''mafia'' then 6 else 2 end) or v_total_size > v_max_size then';
  v_new := 'if v_total_size < 2 or v_total_size > v_max_size then';
  if position(v_old in v_definition) = 0 then
    raise exception 'Could not find minimum team size check in create_preformed_team';
  end if;
  v_definition := replace(v_definition, v_old, v_new);
  v_old := '''Mafia teams need 6-7 players; Prison Escape teams need 2-3 players''';
  v_new := '''Mafia teams need 6-11 players; Prison Escape teams need 2-9 players''';
  if position(v_old in v_definition) = 0 then
    raise exception 'Could not find team size validation message in create_preformed_team';
  end if;
  v_definition := replace(v_definition, v_old, v_new);
  execute v_definition;

  v_definition := pg_get_functiondef(
    'public.join_open_team(text,date,smallint,text,text,timestamp with time zone)'::regprocedure
  );
  v_old := 'v_max_size := case when p_game = ''mafia'' then 7 else 3 end;';
  v_new := 'v_max_size := case when p_game = ''mafia'' then 11 else 9 end;';
  if position(v_old in v_definition) = 0 then
    raise exception 'Could not find team capacity in join_open_team';
  end if;
  v_definition := replace(v_definition, v_old, v_new);
  execute v_definition;
end;
$$;

commit;
