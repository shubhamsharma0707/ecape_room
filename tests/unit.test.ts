import assert from "node:assert/strict";
import { BOOKING_CODE, EVENT_DATES, GAMES, SLOT } from "../lib/config";
import { generateBookingCode } from "../lib/codes";
import { buildPublicDaySlots, getSlotStatus } from "../lib/slots";
import {
  ALL_SLOTS,
  formatEventDateFull,
  formatEventDateShort,
  getDefaultEventDate,
  getSlotStartInstant,
  isSlotPast,
} from "../lib/time";
import {
  createTeamSchema,
  joinTeamSchema,
  normalizePhone,
  normalizeText,
} from "../lib/validation";

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`✓ ${name}`);
}

test("Slot definitions match section 4 exact labels", () => {
  assert.equal(ALL_SLOTS.length, SLOT.count);
  assert.deepEqual(
    ALL_SLOTS.map((s) => s.label),
    [
      "12:00 PM – 12:50 PM",
      "1:00 PM – 1:50 PM",
      "2:00 PM – 2:50 PM",
      "3:00 PM – 3:50 PM",
      "4:00 PM – 4:50 PM",
      "5:00 PM – 5:50 PM",
    ],
  );
});

test("IST slot start instants are exact regardless of host TZ", () => {
  // 28 Nov 2026 12:00 IST == 2026-11-28T06:30:00.000Z
  const s0 = getSlotStartInstant("2026-11-28", 0);
  assert.equal(s0.toISOString(), "2026-11-28T06:30:00.000Z");

  // 29 Nov 2026 17:00 IST == 2026-11-29T11:30:00.000Z
  const s5 = getSlotStartInstant("2026-11-29", 5);
  assert.equal(s5.toISOString(), "2026-11-29T11:30:00.000Z");
});

test("Test 15: at 28 Nov 2026 12:30 IST, slot 0 is closed and slot 1 is bookable", () => {
  const now = new Date("2026-11-28T12:30:00+05:30");
  assert.equal(isSlotPast("2026-11-28", 0, now), true);
  assert.equal(isSlotPast("2026-11-28", 1, now), false);
  assert.equal(isSlotPast("2026-11-29", 0, now), false);

  const day1 = buildPublicDaySlots({
    game: "mafia",
    date: "2026-11-28",
    teamsBySlot: new Map(),
    blockedSlots: new Set(),
    now,
  });
  assert.equal(day1[0].status, "closed");
  assert.equal(day1[1].status, "available");
});

test("Default event date selects first date not yet fully past", () => {
  assert.equal(getDefaultEventDate(new Date("2026-11-27T21:00:00+05:30")), "2026-11-28");
  assert.equal(getDefaultEventDate(new Date("2026-11-28T16:59:59+05:30")), "2026-11-28");
  assert.equal(getDefaultEventDate(new Date("2026-11-28T17:05:00+05:30")), "2026-11-29");
  assert.equal(formatEventDateShort(EVENT_DATES[0]), "28 Nov");
  assert.equal(formatEventDateFull(EVENT_DATES[1]), "29 Nov 2026");
});

test("getSlotStatus covers all 5 statuses accurately", () => {
  assert.equal(getSlotStatus({ isPast: true, isBlocked: false, team: null, maxTeamSize: 7 }), "closed");
  assert.equal(getSlotStatus({ isPast: false, isBlocked: true, team: null, maxTeamSize: 7 }), "closed");
  assert.equal(getSlotStatus({ isPast: false, isBlocked: false, team: null, maxTeamSize: 7 }), "available");
  assert.equal(getSlotStatus({ isPast: false, isBlocked: false, team: { memberCount: 2, openToJoiners: true }, maxTeamSize: 7 }), "open");
  assert.equal(getSlotStatus({ isPast: false, isBlocked: false, team: { memberCount: 2, openToJoiners: false }, maxTeamSize: 7 }), "booked");
  assert.equal(getSlotStatus({ isPast: false, isBlocked: false, team: { memberCount: 7, openToJoiners: true }, maxTeamSize: 7 }), "full");
});

test("Phone normalization handles +91, 91, 0, spaces, dashes, brackets", () => {
  assert.equal(normalizePhone("+91 98765-43210"), "9876543210");
  assert.equal(normalizePhone("919876543210"), "9876543210");
  assert.equal(normalizePhone("09876543210"), "9876543210");
  assert.equal(normalizePhone("(98765) 43210"), "9876543210");
  assert.equal(normalizeText("  Night   Owls  "), "Night Owls");
});

test("Zod validation rules match section 11", () => {
  const validTeam = createTeamSchema.safeParse({
    game: "mafia",
    date: "2026-11-28",
    slotIndex: 1,
    teamName: "Night Owls",
    leaderName: "Aman Verma",
    leaderPhone: "+91 98765-43210",
    memberNames: ["Riya Sharma", "Karan Singh"],
    openToJoiners: true,
    website: "",
  });
  assert.equal(validTeam.success, true);
  if (validTeam.success) {
    assert.equal(validTeam.data.leaderPhone, "9876543210");
    assert.equal(validTeam.data.openToJoiners, true);
  }

  // Full team forces openToJoiners to false
  const fullPrison = createTeamSchema.safeParse({
    game: "prison_escape",
    date: "2026-11-29",
    slotIndex: 2,
    teamName: "Cellblock 3",
    leaderName: "Aman Verma",
    leaderPhone: "9876543210",
    memberNames: ["Riya Sharma", "Karan Singh"],
    openToJoiners: true,
  });
  assert.equal(fullPrison.success, true);
  if (fullPrison.success) {
    assert.equal(fullPrison.data.openToJoiners, false);
  }

  // Invalid phone
  assert.equal(
    joinTeamSchema.safeParse({
      game: "mafia",
      date: "2026-11-28",
      slotIndex: 0,
      name: "Riya",
      phone: "1234567890",
    }).success,
    false,
  );

  // 1-char name & emoji rejected
  assert.equal(
    joinTeamSchema.safeParse({
      game: "mafia",
      date: "2026-11-28",
      slotIndex: 0,
      name: "A",
      phone: "9876543210",
    }).success,
    false,
  );
  assert.equal(
    joinTeamSchema.safeParse({
      game: "mafia",
      date: "2026-11-28",
      slotIndex: 0,
      name: "Riya 😎",
      phone: "9876543210",
    }).success,
    false,
  );

  // Duplicate member name (case-insensitive)
  const dup = createTeamSchema.safeParse({
    game: "mafia",
    date: "2026-11-28",
    slotIndex: 0,
    teamName: "Alpha",
    leaderName: "Aman Verma",
    leaderPhone: "9876543210",
    memberNames: ["aman verma"],
    openToJoiners: false,
  });
  assert.equal(dup.success, false);

  // Too many members for Prison Escape (max 3 => max 2 others)
  const tooMany = createTeamSchema.safeParse({
    game: "prison_escape",
    date: "2026-11-28",
    slotIndex: 0,
    teamName: "Alpha",
    leaderName: "Aman",
    leaderPhone: "9876543210",
    memberNames: ["Riya", "Karan", "Dev"],
    openToJoiners: false,
  });
  assert.equal(tooMany.success, false);

  // Bad date or slot
  assert.equal(
    joinTeamSchema.safeParse({
      game: "mafia",
      date: "2026-11-30",
      slotIndex: 0,
      name: "Riya",
      phone: "9876543210",
    }).success,
    false,
  );
  assert.equal(
    joinTeamSchema.safeParse({
      game: "mafia",
      date: "2026-11-28",
      slotIndex: 6,
      name: "Riya",
      phone: "9876543210",
    }).success,
    false,
  );
});

test("Booking codes use exact 6-char unambiguous alphabet", () => {
  assert.equal(GAMES.mafia.maxTeamSize, 7);
  assert.equal(GAMES.prison_escape.maxTeamSize, 3);
  for (let i = 0; i < 50; i++) {
    const code = generateBookingCode();
    assert.equal(code.length, BOOKING_CODE.length);
    for (const ch of code) {
      assert.ok(BOOKING_CODE.alphabet.includes(ch));
      assert.ok(!"0O1I".includes(ch));
    }
  }
});

console.log(`\nAll ${passed} unit tests passed!`);
