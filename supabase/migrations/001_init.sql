-- Damru x Sannidhyam Escape Games Pre-Registration Schema & RPCs

create extension if not exists pgcrypto;

create table if not exists teams (
  id               uuid primary key default gen_random_uuid(),
  game             text      not null check (game in ('mafia','prison_escape')),
  event_date       date      not null,
  slot_index       smallint  not null check (slot_index between 0 and 5),
  team_type        text      not null check (team_type in ('preformed','solo_pool')),
  team_name        text      not null,
  open_to_joiners  boolean   not null default false,
  booking_code     text      not null unique,
  created_at       timestamptz not null default now(),

  -- ONE team per slot per game, enforced by the database
  unique (game, event_date, slot_index),
  -- needed for the composite FK from members
  unique (id, game, event_date, slot_index),
  -- solo pools are always open
  check (team_type = 'preformed' or open_to_joiners = true)
);

create table if not exists members (
  id          uuid primary key default gen_random_uuid(),
  team_id     uuid      not null,
  game        text      not null,
  event_date  date      not null,
  slot_index  smallint  not null,
  position    smallint  not null,        -- seat number inside the team
  role        text      not null check (role in ('leader','member','solo')),
  name        text      not null,
  phone       text,                      -- 10-digit Indian mobile; null for role='member'
  created_at  timestamptz not null default now(),

  -- keeps denormalised columns identical to the parent team
  foreign key (team_id, game, event_date, slot_index)
    references teams (id, game, event_date, slot_index) on delete cascade,

  -- a seat can be taken only once
  unique (team_id, position),

  -- hard capacity limit per game, enforced in the DB
  check (
    (game = 'mafia'         and position between 1 and 7) or
    (game = 'prison_escape' and position between 1 and 3)
  ),

  -- leader/solo must have a valid phone; plain members must not
  check (
    (role = 'member' and phone is null) or
    (role in ('leader','solo') and phone ~ '^[6-9][0-9]{9}$')
  )
);

-- one booking per phone per game
create unique index if not exists members_game_phone_uq
  on members (game, phone) where phone is not null;

-- same phone cannot be in two games at the same date+slot
create unique index if not exists members_time_phone_uq
  on members (event_date, slot_index, phone) where phone is not null;

create table if not exists blocked_slots (
  game        text     not null,
  event_date  date     not null,
  slot_index  smallint not null,
  reason      text,
  created_at  timestamptz not null default now(),
  primary key (game, event_date, slot_index)
);

create table if not exists audit_log (
  id         bigserial primary key,
  action     text not null,        -- e.g. 'team_deleted','member_removed','slot_blocked'
  payload    jsonb not null,
  created_at timestamptz not null default now()
);

-- Lock everything down; only the server (service role) touches data.
alter table teams         enable row level security;
alter table members       enable row level security;
alter table blocked_slots enable row level security;
alter table audit_log     enable row level security;
-- NO policies are created -> anon key can read/write nothing.

-- Helper: unambiguous 6-character booking code
create or replace function gen_booking_code()
returns text
language plpgsql
as $$
declare
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  -- Use PostgreSQL's built-in UUID generator so this works even when pgcrypto
  -- is installed outside the SECURITY DEFINER function's restricted search_path.
  v_bytes bytea := decode(replace(pg_catalog.gen_random_uuid()::text, '-', ''), 'hex');
  v_code text := '';
  v_idx int;
begin
  for i in 0..5 loop
    v_idx := (get_byte(v_bytes, i) % 32) + 1;
    v_code := v_code || substr(v_alphabet, v_idx, 1);
  end loop;
  return v_code;
end;
$$;

-- Helper: IST slot start timestamp
create or replace function get_slot_start_ist(p_event_date date, p_slot_index smallint)
returns timestamptz
language sql
immutable
as $$
  select ((p_event_date::text || ' ' || lpad((12 + p_slot_index)::text, 2, '0') || ':00:00+05:30')::timestamptz);
$$;

-- Helper: fetch booking JSON for a given team id
create or replace function get_team_booking_json(p_team_id uuid)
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
    'filled', (select count(*)::int from members m where m.team_id = t.id),
    'max', case when t.game = 'mafia' then 7 else 3 end
  )
  from teams t
  where t.id = p_team_id;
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

  if p_slot_index < 0 or p_slot_index > 5 then
    return jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Invalid slot');
  end if;

  v_max_size := case when p_game = 'mafia' then 7 else 3 end;
  v_other_count := coalesce(array_length(p_member_names, 1), 0);
  v_total_size := 1 + v_other_count;

  if v_total_size < 2 or v_total_size > v_max_size then
    return jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Invalid team size');
  end if;

  -- Step 1: Reject past or blocked slots
  if p_now >= get_slot_start_ist(p_event_date, p_slot_index)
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

  if p_slot_index < 0 or p_slot_index > 5 then
    return jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Invalid slot');
  end if;

  v_max_size := case when p_game = 'mafia' then 7 else 3 end;

  -- Step 1: Reject past or blocked slots
  if p_now >= get_slot_start_ist(p_event_date, p_slot_index)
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
