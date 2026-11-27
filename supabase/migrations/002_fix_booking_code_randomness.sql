-- Fix booking-code generation in projects where pgcrypto lives outside `public`.
-- Booking RPCs use SECURITY DEFINER with search_path=public, so unqualified
-- gen_random_bytes() is not visible there. gen_random_uuid() is built into PostgreSQL.
create or replace function gen_booking_code()
returns text
language plpgsql
as $$
declare
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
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
