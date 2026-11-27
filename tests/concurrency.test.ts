import assert from "node:assert/strict";
import { Pool } from "pg";
import { closeDbConnections, rpcCreatePreformedTeam, rpcJoinOpenTeam } from "../lib/db";

const DATABASE_URL = process.env.DATABASE_URL ?? "postgresql://localhost:5432/escape_room";
process.env.DATABASE_URL = DATABASE_URL;

const pool = new Pool({ connectionString: DATABASE_URL });

async function resetDb() {
  await pool.query("truncate table members, teams, blocked_slots, audit_log restart identity cascade");
}

function phoneFor(n: number): string {
  // Valid 10-digit Indian mobile starting with 9
  return `9${String(n).padStart(9, "0")}`;
}

async function run() {
  const beforeEvent = new Date("2026-11-27T21:00:00+05:30");

  // Test 12: 10 parallel Path A requests (different phones) on one empty slot -> 1 succeeds, 9 SLOT_TAKEN
  await resetDb();
  const teamResults = await Promise.all(
    Array.from({ length: 10 }, (_, i) =>
      rpcCreatePreformedTeam({
        game: "mafia",
        date: "2026-11-28",
        slotIndex: 0,
        teamName: `Team ${i + 1}`,
        leaderName: `Leader ${i + 1}`,
        leaderPhone: phoneFor(100 + i),
        memberNames: ["Player Two"],
        openToJoiners: false,
        now: beforeEvent,
      }),
    ),
  );
  const teamWins = teamResults.filter((r) => r.ok);
  const teamLosses = teamResults.filter((r) => !r.ok && r.code === "SLOT_TAKEN");
  assert.equal(teamWins.length, 1, `Expected 1 Path A win, got ${teamWins.length}`);
  assert.equal(teamLosses.length, 9, `Expected 9 SLOT_TAKEN, got ${teamLosses.length}`);
  console.log("✓ Test 12: 10 parallel Path A -> 1 success, 9 SLOT_TAKEN");

  // Test 13a: 15 parallel join requests on empty Mafia slot -> 7 succeed, 8 SLOT_FULL
  await resetDb();
  const mafiaJoinResults = await Promise.all(
    Array.from({ length: 15 }, (_, i) =>
      rpcJoinOpenTeam({
        game: "mafia",
        date: "2026-11-28",
        slotIndex: 1,
        name: `Mafia Player ${i + 1}`,
        phone: phoneFor(200 + i),
        now: beforeEvent,
      }),
    ),
  );
  const mafiaWins = mafiaJoinResults.filter((r) => r.ok);
  const mafiaFull = mafiaJoinResults.filter((r) => !r.ok && r.code === "SLOT_FULL");
  assert.equal(mafiaWins.length, 7, `Expected 7 Mafia join wins, got ${JSON.stringify(mafiaJoinResults)}`);
  assert.equal(mafiaFull.length, 8, `Expected 8 SLOT_FULL, got ${mafiaFull.length}`);
  console.log("✓ Test 13a: 15 parallel Mafia joins -> 7 succeed, 8 SLOT_FULL");

  // Test 13b: 10 parallel join requests on empty Prison Escape slot -> 3 succeed, 7 SLOT_FULL
  await resetDb();
  const prisonJoinResults = await Promise.all(
    Array.from({ length: 10 }, (_, i) =>
      rpcJoinOpenTeam({
        game: "prison_escape",
        date: "2026-11-29",
        slotIndex: 2,
        name: `Prison Player ${i + 1}`,
        phone: phoneFor(300 + i),
        now: beforeEvent,
      }),
    ),
  );
  const prisonWins = prisonJoinResults.filter((r) => r.ok);
  const prisonFull = prisonJoinResults.filter((r) => !r.ok && r.code === "SLOT_FULL");
  assert.equal(prisonWins.length, 3, `Expected 3 Prison join wins, got ${prisonWins.length}`);
  assert.equal(prisonFull.length, 7, `Expected 7 SLOT_FULL, got ${prisonFull.length}`);
  console.log("✓ Test 13b: 10 parallel Prison Escape joins -> 3 succeed, 7 SLOT_FULL");

  // Test 8.3c: Path A racing Path B on an empty slot
  await resetDb();
  const [raceA, raceB] = await Promise.all([
    rpcCreatePreformedTeam({
      game: "mafia",
      date: "2026-11-28",
      slotIndex: 3,
      teamName: "Racers",
      leaderName: "Alice",
      leaderPhone: phoneFor(401),
      memberNames: ["Bob"],
      openToJoiners: false,
      now: beforeEvent,
    }),
    rpcJoinOpenTeam({
      game: "mafia",
      date: "2026-11-28",
      slotIndex: 3,
      name: "Charlie",
      phone: phoneFor(402),
      now: beforeEvent,
    }),
  ]);
  const validRace =
    (raceA.ok && !raceB.ok && raceB.code === "SLOT_CLOSED_TO_JOINERS") ||
    (raceB.ok && !raceA.ok && raceA.code === "SLOT_TAKEN");
  assert.equal(validRace, true, `Unexpected race outcome: ${JSON.stringify({ raceA, raceB })}`);
  console.log("✓ Test 8.3c: Path A vs Path B race yields deterministic consistent state");

  // Test 14: DB inspection invariants
  const { rows: overfull } = await pool.query(`
    select t.id, t.game, count(m.id) as cnt
    from teams t join members m on m.team_id = t.id
    group by t.id
    having (t.game = 'mafia' and count(m.id) > 7)
        or (t.game = 'prison_escape' and count(m.id) > 3)
  `);
  assert.equal(overfull.length, 0);

  const { rows: dupPositions } = await pool.query(`
    select team_id, position, count(*) from members group by team_id, position having count(*) > 1
  `);
  assert.equal(dupPositions.length, 0);

  const { rows: dupPhones } = await pool.query(`
    select game, phone, count(*) from members where phone is not null group by game, phone having count(*) > 1
  `);
  assert.equal(dupPhones.length, 0);
  console.log("✓ Test 14: DB invariants verified (capacity, positions, phone uniqueness)");

  await resetDb();
  await pool.end();
  await closeDbConnections();
  console.log("\nAll concurrency tests passed!");
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
