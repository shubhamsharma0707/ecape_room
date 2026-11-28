-- Make every non-full team joinable, including older bookings whose stored
-- open_to_joiners flag is false. This migration does not update booking rows.
begin;

-- Report the effective joinability while preserving legacy booking data as-is.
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
    'openToJoiners', (select count(*)::int from public.members m where m.team_id = t.id)
      < case when t.game = 'mafia' then 11 else 9 end,
    'filled', (select count(*)::int from public.members m where m.team_id = t.id),
    'max', case when t.game = 'mafia' then 11 else 9 end
  )
  from public.teams t
  where t.id = p_team_id;
$$;

-- Keep the existing secured RPC and its concurrency/phone checks; remove only
-- the old opt-in gate so every under-capacity team accepts a join request.
do $$
declare
  v_definition text;
  v_old text := $old$if not v_team.open_to_joiners then
        return jsonb_build_object('ok', false, 'code', 'SLOT_CLOSED_TO_JOINERS');
      end if;$old$;
begin
  v_definition := pg_get_functiondef(
    'public.join_open_team(text,date,smallint,text,text,timestamp with time zone)'::regprocedure
  );
  if position(v_old in v_definition) = 0 then
    raise exception 'Could not find the legacy join opt-in check in join_open_team';
  end if;
  v_definition := replace(v_definition, v_old, '');
  execute v_definition;
end;
$$;

commit;
