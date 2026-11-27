-- Mafia 30-minute rounds with a 10-minute reset between starts.
-- Nov 28 preserves its 1:00 PM booking at internal slot_index 1; 12:40 PM is skipped to avoid overlap.
-- Nov 29 uses 40-minute starts from noon through 4:40 PM.

alter table teams add column slot_number smallint generated always as ((slot_index + 1)::smallint) stored;
alter table members add column slot_number smallint generated always as ((slot_index + 1)::smallint) stored;
alter table blocked_slots add column slot_number smallint generated always as ((slot_index + 1)::smallint) stored;
comment on column teams.slot_index is 'Zero-based internal index; slot_number is the human-facing number.';
comment on column members.slot_index is 'Zero-based internal index; slot_number is the human-facing number.';
comment on column blocked_slots.slot_index is 'Zero-based internal index; slot_number is the human-facing number.';

alter table teams drop constraint if exists teams_slot_index_check;
alter table teams add constraint teams_slot_index_check check (
  (game = 'mafia' and event_date = date '2026-11-28' and slot_index between 0 and 6)
  or (game = 'mafia' and event_date = date '2026-11-29' and slot_index between 0 and 7)
  or (game = 'prison_escape' and slot_index between 0 and 5)
);
alter table blocked_slots drop constraint if exists blocked_slots_slot_index_check;
alter table blocked_slots add constraint blocked_slots_slot_index_check check (
  (game = 'mafia' and event_date = date '2026-11-28' and slot_index between 0 and 6)
  or (game = 'mafia' and event_date = date '2026-11-29' and slot_index between 0 and 7)
  or (game = 'prison_escape' and slot_index between 0 and 5)
);

-- Game/date aware start time. Mafia is 30 minutes plus a 10-minute reset.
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
  elsif p_game = 'mafia' and p_event_date = date '2026-11-28' then
    v_start := (array[time '12:00', time '13:00', time '13:40', time '14:20', time '15:00', time '15:40', time '16:20'])[p_slot_index + 1];
  elsif p_game = 'mafia' and p_event_date = date '2026-11-29' then
    v_start := (array[time '12:00', time '12:40', time '13:20', time '14:00', time '14:40', time '15:20', time '16:00', time '16:40'])[p_slot_index + 1];
  end if;
  if v_start is null then return null; end if;
  return (p_event_date::text || ' ' || to_char(v_start, 'HH24:MI:SS') || '+05:30')::timestamptz;
end;
$$;

-- RPC 8.1: create_preformed_team
create or replace function create_preformed_team(
  p_game text,
  p_event_date date,
  p_slot_index smallint,
  p_team_name text,
  p_leader_name text,
  p_leader_phone text,
  p_member_names text[],
  p_open_to_joiners boolean,
  p_now timestamptz default now()
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_max_size int;
  v_other_count int;
  v_total_size int;
  v_open boolean;
  v_existing_team_id uuid;
  v_team_id uuid;
  v_code text;
  v_constraint text;
  v_attempt int := 0;
  v_idx int;
begin
  if p_game not in ('mafia', 'prison_escape') then
    return jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Invalid game');
  end if;

  if p_slot_index < 0 or p_slot_index > (case when p_game = 'mafia' and p_event_date = date '2026-11-28' then 6 when p_game = 'mafia' and p_event_date = date '2026-11-29' then 7 else 5 end) then
    return jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Invalid slot');
  end if;

  v_max_size := case when p_game = 'mafia' then 7 else 3 end;
  v_other_count := coalesce(array_length(p_member_names, 1), 0);
  v_total_size := 1 + v_other_count;

  if v_total_size < 2 or v_total_size > v_max_size then
    return jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Invalid team size');
  end if;

  -- Step 1: Reject past or blocked slots
  if p_now >= get_slot_start_ist(p_game, p_event_date, p_slot_index)
     or exists (
       select 1 from blocked_slots
       where game = p_game and event_date = p_event_date and slot_index = p_slot_index
     ) then
    return jsonb_build_object('ok', false, 'code', 'SLOT_CLOSED');
  end if;

  -- Step 2: Idempotent retry for same phone in same game+date+slot
  select m.team_id into v_existing_team_id
  from members m
  where m.game = p_game
    and m.event_date = p_event_date
    and m.slot_index = p_slot_index
    and m.phone = p_leader_phone
  limit 1;

  if v_existing_team_id is not null then
    return jsonb_build_object(
      'ok', true,
      'alreadyBooked', true,
      'booking', get_team_booking_json(v_existing_team_id)
    );
  end if;

  v_open := (v_total_size < v_max_size) and coalesce(p_open_to_joiners, false);

  loop
    v_attempt := v_attempt + 1;
    v_code := gen_booking_code();

    begin
      insert into teams (
        game, event_date, slot_index, team_type, team_name, open_to_joiners, booking_code
      )
      values (
        p_game, p_event_date, p_slot_index, 'preformed', p_team_name, v_open, v_code
      )
      on conflict (game, event_date, slot_index) do nothing
      returning id into v_team_id;

      if v_team_id is null then
        -- Check once more in case of simultaneous double-tap by same phone
        select m.team_id into v_existing_team_id
        from members m
        where m.game = p_game
          and m.event_date = p_event_date
          and m.slot_index = p_slot_index
          and m.phone = p_leader_phone
        limit 1;

        if v_existing_team_id is not null then
          return jsonb_build_object(
            'ok', true,
            'alreadyBooked', true,
            'booking', get_team_booking_json(v_existing_team_id)
          );
        end if;

        return jsonb_build_object('ok', false, 'code', 'SLOT_TAKEN');
      end if;

      insert into members (
        team_id, game, event_date, slot_index, position, role, name, phone
      )
      values (
        v_team_id, p_game, p_event_date, p_slot_index, 1, 'leader', p_leader_name, p_leader_phone
      );

      for v_idx in 1..v_other_count loop
        insert into members (
          team_id, game, event_date, slot_index, position, role, name, phone
        )
        values (
          v_team_id, p_game, p_event_date, p_slot_index, (v_idx + 1)::smallint, 'member', p_member_names[v_idx], null
        );
      end loop;

      return jsonb_build_object(
        'ok', true,
        'alreadyBooked', false,
        'booking', get_team_booking_json(v_team_id)
      );

    exception
      when unique_violation then
        get stacked diagnostics v_constraint = constraint_name;
        if v_constraint = 'teams_booking_code_key' and v_attempt < 5 then
          continue;
        elsif v_constraint = 'members_game_phone_uq' then
          return jsonb_build_object('ok', false, 'code', 'PHONE_ALREADY_BOOKED_GAME');
        elsif v_constraint = 'members_time_phone_uq' then
          return jsonb_build_object('ok', false, 'code', 'PHONE_TIME_CONFLICT');
        elsif v_constraint = 'teams_game_event_date_slot_index_key' then
          return jsonb_build_object('ok', false, 'code', 'SLOT_TAKEN');
        else
          raise;
        end if;
    end;
  end loop;
end;
$$;
-- RPC 8.2: join_open_team
create or replace function join_open_team(
  p_game text,
  p_event_date date,
  p_slot_index smallint,
  p_name text,
  p_phone text,
  p_now timestamptz default now()
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_max_size int;
  v_existing_team_id uuid;
  v_team record;
  v_team_id uuid;
  v_code text;
  v_pos smallint;
  v_constraint text;
  v_attempt int := 0;
begin
  if p_game not in ('mafia', 'prison_escape') then
    return jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Invalid game');
  end if;

  if p_slot_index < 0 or p_slot_index > (case when p_game = 'mafia' and p_event_date = date '2026-11-28' then 6 when p_game = 'mafia' and p_event_date = date '2026-11-29' then 7 else 5 end) then
    return jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Invalid slot');
  end if;

  v_max_size := case when p_game = 'mafia' then 7 else 3 end;

  -- Step 1: Reject past or blocked slots
  if p_now >= get_slot_start_ist(p_game, p_event_date, p_slot_index)
     or exists (
       select 1 from blocked_slots
       where game = p_game and event_date = p_event_date and slot_index = p_slot_index
     ) then
    return jsonb_build_object('ok', false, 'code', 'SLOT_CLOSED');
  end if;

  -- Step 2: Idempotent retry for same phone in same game+date+slot
  select m.team_id into v_existing_team_id
  from members m
  where m.game = p_game
    and m.event_date = p_event_date
    and m.slot_index = p_slot_index
    and m.phone = p_phone
  limit 1;

  if v_existing_team_id is not null then
    return jsonb_build_object(
      'ok', true,
      'alreadyBooked', true,
      'booking', get_team_booking_json(v_existing_team_id)
    );
  end if;

  loop
    v_attempt := v_attempt + 1;
    if v_attempt > 5 then
      return jsonb_build_object('ok', false, 'code', 'SERVER_ERROR');
    end if;

    v_team_id := null;
    v_code := gen_booking_code();

    begin
      -- Check if a team already exists and lock it
      select id, open_to_joiners into v_team
      from teams
      where game = p_game and event_date = p_event_date and slot_index = p_slot_index
      for update;

      if not found then
        insert into teams (
          game, event_date, slot_index, team_type, team_name, open_to_joiners, booking_code
        )
        values (
          p_game, p_event_date, p_slot_index, 'solo_pool', 'Open Team', true, v_code
        )
        on conflict (game, event_date, slot_index) do nothing
        returning id into v_team_id;

        if v_team_id is null then
          -- Lost the creation race; loop and lock the created team
          continue;
        end if;

        insert into members (
          team_id, game, event_date, slot_index, position, role, name, phone
        )
        values (
          v_team_id, p_game, p_event_date, p_slot_index, 1, 'solo', p_name, p_phone
        );

        return jsonb_build_object(
          'ok', true,
          'alreadyBooked', false,
          'booking', get_team_booking_json(v_team_id)
        );
      end if;

      -- Team exists and is locked FOR UPDATE
      select m.team_id into v_existing_team_id
      from members m
      where m.team_id = v_team.id and m.phone = p_phone
      limit 1;

      if v_existing_team_id is not null then
        return jsonb_build_object(
          'ok', true,
          'alreadyBooked', true,
          'booking', get_team_booking_json(v_existing_team_id)
        );
      end if;

      if not v_team.open_to_joiners then
        return jsonb_build_object('ok', false, 'code', 'SLOT_CLOSED_TO_JOINERS');
      end if;

      select s.pos::smallint into v_pos
      from generate_series(1, v_max_size) as s(pos)
      left join members m on m.team_id = v_team.id and m.position = s.pos
      where m.id is null
      order by s.pos
      limit 1;

      if v_pos is null then
        return jsonb_build_object('ok', false, 'code', 'SLOT_FULL');
      end if;

      insert into members (
        team_id, game, event_date, slot_index, position, role, name, phone
      )
      values (
        v_team.id, p_game, p_event_date, p_slot_index, v_pos, 'solo', p_name, p_phone
      );

      return jsonb_build_object(
        'ok', true,
        'alreadyBooked', false,
        'booking', get_team_booking_json(v_team.id)
      );

    exception
      when unique_violation then
        get stacked diagnostics v_constraint = constraint_name;
        if v_constraint = 'teams_booking_code_key' then
          continue;
        elsif v_constraint = 'members_game_phone_uq' then
          return jsonb_build_object('ok', false, 'code', 'PHONE_ALREADY_BOOKED_GAME');
        elsif v_constraint = 'members_time_phone_uq' then
          return jsonb_build_object('ok', false, 'code', 'PHONE_TIME_CONFLICT');
        elsif v_constraint = 'members_team_id_position_key' then
          continue;
        else
          raise;
        end if;
    end;
  end loop;
end;
$$;