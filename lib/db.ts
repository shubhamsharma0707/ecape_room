import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { Pool } from "pg";
import type { EventDate, GameKey } from "./config";

export interface TeamRow {
  id: string;
  game: GameKey;
  event_date: string;
  slot_index: number;
  team_type: "preformed" | "solo_pool";
  team_name: string;
  open_to_joiners: boolean;
  booking_code: string;
  created_at: string;
}

export interface MemberRow {
  id: string;
  team_id: string;
  game: GameKey;
  event_date: string;
  slot_index: number;
  position: number;
  role: "leader" | "member" | "solo";
  name: string;
  phone: string | null;
  created_at: string;
}

export interface BlockedSlotRow {
  game: GameKey;
  event_date: string;
  slot_index: number;
  reason: string | null;
  created_at: string;
}

export interface RpcBookingPayload {
  code: string;
  game: GameKey;
  date: EventDate;
  slotIndex: number;
  teamType: "preformed" | "solo_pool";
  teamName: string;
  openToJoiners: boolean;
  filled: number;
  max: number;
}

export type RpcBookingResult =
  | {
      ok: true;
      alreadyBooked: boolean;
      booking: RpcBookingPayload;
    }
  | {
      ok: false;
      code:
        | "VALIDATION_ERROR"
        | "SLOT_CLOSED"
        | "SLOT_TAKEN"
        | "SLOT_CLOSED_TO_JOINERS"
        | "SLOT_FULL"
        | "PHONE_ALREADY_BOOKED_GAME"
        | "PHONE_TIME_CONFLICT"
        | "SERVER_ERROR";
      message?: string;
    };

let supabaseSingleton: SupabaseClient | null = null;
let pgPoolSingleton: Pool | null = null;

function hasSupabaseConfig(): boolean {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

function getSupabase(): SupabaseClient {
  if (!supabaseSingleton) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) {
      throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set");
    }
    supabaseSingleton = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return supabaseSingleton;
}

function getPgPool(): Pool {
  if (!pgPoolSingleton) {
    const conn = process.env.DATABASE_URL;
    if (!conn) {
      throw new Error("Either SUPABASE_URL+SUPABASE_SERVICE_ROLE_KEY or DATABASE_URL must be set");
    }
    pgPoolSingleton = new Pool({ connectionString: conn, max: 20 });
  }
  return pgPoolSingleton;
}

export async function closeDbConnections(): Promise<void> {
  if (pgPoolSingleton) {
    await pgPoolSingleton.end();
    pgPoolSingleton = null;
  }
}

export async function consumeRateLimitBucket(params: {
  bucketHash: string;
  limit: number;
  windowMs: number;
}): Promise<{ allowed: boolean; retryAfterSec: number }> {
  const { data, error } = await getSupabase().rpc("consume_rate_limit", {
    p_bucket_hash: params.bucketHash,
    p_limit: params.limit,
    p_window_ms: params.windowMs,
  });
  if (error) throw error;
  if (!data || typeof data.allowed !== "boolean") {
    throw new Error("Rate limit function returned an invalid response");
  }
  return {
    allowed: data.allowed,
    retryAfterSec: Number(data.retryAfterSec) || 0,
  };
}

export async function fetchPublicSlotAggregates(game: GameKey): Promise<{
  teamCounts: Array<{ event_date: string; slot_index: number; open_to_joiners: boolean; member_count: number }>;
  blockedSlots: Array<{ event_date: string; slot_index: number }>;
}> {
  if (hasSupabaseConfig()) {
    const sb = getSupabase();
    const [{ data: teams, error: tErr }, { data: members, error: mErr }, { data: blocked, error: bErr }] =
      await Promise.all([
        sb.from("teams").select("id, event_date, slot_index, open_to_joiners").eq("game", game),
        sb.from("members").select("team_id").eq("game", game),
        sb.from("blocked_slots").select("event_date, slot_index").eq("game", game),
      ]);

    if (tErr || mErr || bErr) {
      throw tErr || mErr || bErr;
    }

    const countsByTeam = new Map<string, number>();
    for (const m of members ?? []) {
      countsByTeam.set(m.team_id, (countsByTeam.get(m.team_id) ?? 0) + 1);
    }

    return {
      teamCounts: (teams ?? []).map((t) => ({
        event_date: String(t.event_date),
        slot_index: Number(t.slot_index),
        open_to_joiners: Boolean(t.open_to_joiners),
        member_count: countsByTeam.get(t.id) ?? 0,
      })),
      blockedSlots: (blocked ?? []).map((b) => ({
        event_date: String(b.event_date),
        slot_index: Number(b.slot_index),
      })),
    };
  }

  const pool = getPgPool();
  const [teamsRes, blockedRes] = await Promise.all([
    pool.query<{
      event_date: string;
      slot_index: number;
      open_to_joiners: boolean;
      member_count: string;
    }>(
      `select to_char(t.event_date, 'YYYY-MM-DD') as event_date,
              t.slot_index,
              t.open_to_joiners,
              count(m.id)::text as member_count
       from teams t
       left join members m on m.team_id = t.id
       where t.game = $1
       group by t.id`,
      [game],
    ),
    pool.query<{ event_date: string; slot_index: number }>(
      `select to_char(event_date, 'YYYY-MM-DD') as event_date, slot_index
       from blocked_slots
       where game = $1`,
      [game],
    ),
  ]);

  return {
    teamCounts: teamsRes.rows.map((r) => ({
      event_date: r.event_date,
      slot_index: Number(r.slot_index),
      open_to_joiners: r.open_to_joiners,
      member_count: Number(r.member_count),
    })),
    blockedSlots: blockedRes.rows.map((r) => ({
      event_date: r.event_date,
      slot_index: Number(r.slot_index),
    })),
  };
}

export async function rpcCreatePreformedTeam(params: {
  game: GameKey;
  date: EventDate;
  slotIndex: number;
  teamName: string;
  leaderName: string;
  leaderPhone: string;
  memberNames: string[];
  openToJoiners: boolean;
  now: Date;
}): Promise<RpcBookingResult> {
  if (hasSupabaseConfig()) {
    const sb = getSupabase();
    const { data, error } = await sb.rpc("create_preformed_team", {
      p_game: params.game,
      p_event_date: params.date,
      p_slot_index: params.slotIndex,
      p_team_name: params.teamName,
      p_leader_name: params.leaderName,
      p_leader_phone: params.leaderPhone,
      p_member_names: params.memberNames,
      p_open_to_joiners: params.openToJoiners,
      p_now: params.now.toISOString(),
    });
    if (error) throw error;
    return data as RpcBookingResult;
  }

  const pool = getPgPool();
  const res = await pool.query<{ result: RpcBookingResult }>(
    `select create_preformed_team($1, $2::date, $3::smallint, $4, $5, $6, $7::text[], $8, $9::timestamptz) as result`,
    [
      params.game,
      params.date,
      params.slotIndex,
      params.teamName,
      params.leaderName,
      params.leaderPhone,
      params.memberNames,
      params.openToJoiners,
      params.now.toISOString(),
    ],
  );
  return res.rows[0].result;
}

export async function rpcJoinOpenTeam(params: {
  game: GameKey;
  date: EventDate;
  slotIndex: number;
  name: string;
  phone: string;
  now: Date;
}): Promise<RpcBookingResult> {
  if (hasSupabaseConfig()) {
    const sb = getSupabase();
    const { data, error } = await sb.rpc("join_open_team", {
      p_game: params.game,
      p_event_date: params.date,
      p_slot_index: params.slotIndex,
      p_name: params.name,
      p_phone: params.phone,
      p_now: params.now.toISOString(),
    });
    if (error) throw error;
    return data as RpcBookingResult;
  }

  const pool = getPgPool();
  const res = await pool.query<{ result: RpcBookingResult }>(
    `select join_open_team($1, $2::date, $3::smallint, $4, $5, $6::timestamptz) as result`,
    [
      params.game,
      params.date,
      params.slotIndex,
      params.name,
      params.phone,
      params.now.toISOString(),
    ],
  );
  return res.rows[0].result;
}

export interface AdminTeamWithMembers extends TeamRow {
  members: MemberRow[];
}

export async function fetchAdminData(filters: {
  game?: GameKey;
  date?: EventDate;
}): Promise<{
  teams: AdminTeamWithMembers[];
  blockedSlots: BlockedSlotRow[];
}> {
  if (hasSupabaseConfig()) {
    const sb = getSupabase();
    let tQuery = sb.from("teams").select("*");
    let mQuery = sb.from("members").select("*").order("position", { ascending: true });
    let bQuery = sb.from("blocked_slots").select("*");

    if (filters.game) {
      tQuery = tQuery.eq("game", filters.game);
      mQuery = mQuery.eq("game", filters.game);
      bQuery = bQuery.eq("game", filters.game);
    }
    if (filters.date) {
      tQuery = tQuery.eq("event_date", filters.date);
      mQuery = mQuery.eq("event_date", filters.date);
      bQuery = bQuery.eq("event_date", filters.date);
    }

    const [{ data: teams, error: tErr }, { data: members, error: mErr }, { data: blocked, error: bErr }] =
      await Promise.all([tQuery, mQuery, bQuery]);
    if (tErr || mErr || bErr) throw tErr || mErr || bErr;

    const membersByTeam = new Map<string, MemberRow[]>();
    for (const m of (members ?? []) as MemberRow[]) {
      const list = membersByTeam.get(m.team_id) ?? [];
      list.push(m);
      membersByTeam.set(m.team_id, list);
    }

    return {
      teams: ((teams ?? []) as TeamRow[]).map((t) => ({
        ...t,
        event_date: String(t.event_date),
        slot_index: Number(t.slot_index),
        members: membersByTeam.get(t.id) ?? [],
      })),
      blockedSlots: ((blocked ?? []) as BlockedSlotRow[]).map((b) => ({
        ...b,
        event_date: String(b.event_date),
        slot_index: Number(b.slot_index),
      })),
    };
  }

  const pool = getPgPool();
  const clauses: string[] = [];
  const params: unknown[] = [];
  if (filters.game) {
    params.push(filters.game);
    clauses.push(`game = $${params.length}`);
  }
  if (filters.date) {
    params.push(filters.date);
    clauses.push(`event_date = $${params.length}::date`);
  }
  const where = clauses.length > 0 ? `where ${clauses.join(" and ")}` : "";

  const [teamsRes, membersRes, blockedRes] = await Promise.all([
    pool.query<TeamRow>(
      `select id, game, to_char(event_date, 'YYYY-MM-DD') as event_date, slot_index, team_type, team_name, open_to_joiners, booking_code, created_at::text
       from teams ${where}
       order by event_date asc, slot_index asc, game asc`,
      params,
    ),
    pool.query<MemberRow>(
      `select id, team_id, game, to_char(event_date, 'YYYY-MM-DD') as event_date, slot_index, position, role, name, phone, created_at::text
       from members ${where}
       order by position asc`,
      params,
    ),
    pool.query<BlockedSlotRow>(
      `select game, to_char(event_date, 'YYYY-MM-DD') as event_date, slot_index, reason, created_at::text
       from blocked_slots ${where}`,
      params,
    ),
  ]);

  const membersByTeam = new Map<string, MemberRow[]>();
  for (const m of membersRes.rows) {
    const list = membersByTeam.get(m.team_id) ?? [];
    list.push({ ...m, slot_index: Number(m.slot_index), position: Number(m.position) });
    membersByTeam.set(m.team_id, list);
  }

  return {
    teams: teamsRes.rows.map((t) => ({
      ...t,
      slot_index: Number(t.slot_index),
      members: membersByTeam.get(t.id) ?? [],
    })),
    blockedSlots: blockedRes.rows.map((b) => ({
      ...b,
      slot_index: Number(b.slot_index),
    })),
  };
}

export async function adminDeleteTeam(teamId: string): Promise<boolean> {
  if (hasSupabaseConfig()) {
    const sb = getSupabase();
    const { data: team } = await sb.from("teams").select("id, game, event_date, slot_index, team_name, booking_code").eq("id", teamId).maybeSingle();
    if (!team) return false;
    const { error } = await sb.from("teams").delete().eq("id", teamId);
    if (error) throw error;
    await sb.from("audit_log").insert({ action: "team_deleted", payload: team });
    return true;
  }

  const pool = getPgPool();
  const client = await pool.connect();
  try {
    await client.query("begin");
    const del = await client.query(
      `delete from teams where id = $1::uuid returning id, game, to_char(event_date, 'YYYY-MM-DD') as event_date, slot_index, team_name, booking_code`,
      [teamId],
    );
    if (del.rowCount === 0) {
      await client.query("rollback");
      return false;
    }
    await client.query(`insert into audit_log (action, payload) values ('team_deleted', $1::jsonb)`, [
      JSON.stringify(del.rows[0]),
    ]);
    await client.query("commit");
    return true;
  } catch (err) {
    await client.query("rollback");
    throw err;
  } finally {
    client.release();
  }
}

export async function adminRemoveSoloMember(
  memberId: string,
): Promise<{ ok: true; teamDeleted: boolean } | { ok: false; reason: "not_found" | "not_solo" }> {
  if (hasSupabaseConfig()) {
    const sb = getSupabase();
    const { data: member } = await sb
      .from("members")
      .select("id, team_id, game, event_date, slot_index, role, position, name")
      .eq("id", memberId)
      .maybeSingle();

    if (!member) return { ok: false, reason: "not_found" };
    if (member.role !== "solo") return { ok: false, reason: "not_solo" };

    const { error: delErr } = await sb.from("members").delete().eq("id", memberId);
    if (delErr) throw delErr;

    const { count, error: cntErr } = await sb
      .from("members")
      .select("id", { count: "exact", head: true })
      .eq("team_id", member.team_id);
    if (cntErr) throw cntErr;

    let teamDeleted = false;
    if ((count ?? 0) === 0) {
      await sb.from("teams").delete().eq("id", member.team_id);
      teamDeleted = true;
    }

    await sb.from("audit_log").insert({
      action: "member_removed",
      payload: { member_id: member.id, team_id: member.team_id, game: member.game, event_date: member.event_date, slot_index: member.slot_index, position: member.position, team_deleted: teamDeleted },
    });
    return { ok: true, teamDeleted };
  }

  const pool = getPgPool();
  const client = await pool.connect();
  try {
    await client.query("begin");
    const memRes = await client.query<{
      id: string;
      team_id: string;
      game: string;
      event_date: string;
      slot_index: number;
      role: string;
      position: number;
    }>(
      `select id, team_id, game, to_char(event_date, 'YYYY-MM-DD') as event_date, slot_index, role, position
       from members where id = $1::uuid for update`,
      [memberId],
    );
    if (memRes.rowCount === 0) {
      await client.query("rollback");
      return { ok: false, reason: "not_found" };
    }
    const member = memRes.rows[0];
    if (member.role !== "solo") {
      await client.query("rollback");
      return { ok: false, reason: "not_solo" };
    }

    await client.query(`delete from members where id = $1::uuid`, [memberId]);
    const remRes = await client.query<{ cnt: string }>(
      `select count(*)::text as cnt from members where team_id = $1::uuid`,
      [member.team_id],
    );
    let teamDeleted = false;
    if (Number(remRes.rows[0].cnt) === 0) {
      await client.query(`delete from teams where id = $1::uuid`, [member.team_id]);
      teamDeleted = true;
    }

    await client.query(`insert into audit_log (action, payload) values ('member_removed', $1::jsonb)`, [
      JSON.stringify({ ...member, team_deleted: teamDeleted }),
    ]);
    await client.query("commit");
    return { ok: true, teamDeleted };
  } catch (err) {
    await client.query("rollback");
    throw err;
  } finally {
    client.release();
  }
}

export async function adminBlockSlot(params: {
  game: GameKey;
  date: EventDate;
  slotIndex: number;
  reason?: string;
}): Promise<void> {
  if (hasSupabaseConfig()) {
    const sb = getSupabase();
    const { error } = await sb.from("blocked_slots").upsert(
      {
        game: params.game,
        event_date: params.date,
        slot_index: params.slotIndex,
        reason: params.reason ?? null,
      },
      { onConflict: "game,event_date,slot_index" },
    );
    if (error) throw error;
    await sb.from("audit_log").insert({ action: "slot_blocked", payload: params });
    return;
  }

  const pool = getPgPool();
  await pool.query(
    `insert into blocked_slots (game, event_date, slot_index, reason)
     values ($1, $2::date, $3::smallint, $4)
     on conflict (game, event_date, slot_index) do update set reason = excluded.reason`,
    [params.game, params.date, params.slotIndex, params.reason ?? null],
  );
  await pool.query(`insert into audit_log (action, payload) values ('slot_blocked', $1::jsonb)`, [
    JSON.stringify(params),
  ]);
}

export async function adminUnblockSlot(params: {
  game: GameKey;
  date: EventDate;
  slotIndex: number;
}): Promise<void> {
  if (hasSupabaseConfig()) {
    const sb = getSupabase();
    const { error } = await sb
      .from("blocked_slots")
      .delete()
      .eq("game", params.game)
      .eq("event_date", params.date)
      .eq("slot_index", params.slotIndex);
    if (error) throw error;
    await sb.from("audit_log").insert({ action: "slot_unblocked", payload: params });
    return;
  }

  const pool = getPgPool();
  await pool.query(
    `delete from blocked_slots where game = $1 and event_date = $2::date and slot_index = $3::smallint`,
    [params.game, params.date, params.slotIndex],
  );
  await pool.query(`insert into audit_log (action, payload) values ('slot_unblocked', $1::jsonb)`, [
    JSON.stringify(params),
  ]);
}
