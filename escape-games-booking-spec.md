# Damru × Sannidhyam — Escape Games Pre-Registration Website
### Build Specification v1.0 (hand this whole file to the AI builder)

---

## 0. Instructions to the builder (read first)

You are building a **mobile-first slot-booking website** for two campus games: **Mafia** and **Prison Escape**. Students pre-register for a time slot, either as a ready team or as a solo player who wants to be matched into a team.

Rules for you:

1. **Follow this spec literally.** Do not add features that are not listed. Do not remove any rule.
2. Where the spec gives a **default**, use it. All defaults are in `config.ts` (section 4) so organizers can change them without touching logic.
3. **Slot capacity must be enforced in the database, not only in the UI.** Two people clicking at the same time must never produce an over-full team or a double-booked slot (sections 7 and 8).
4. The **public site must never reveal phone numbers or member names** of other people. Public pages only show counts and statuses.
5. When finished, run every test in section 16 and report which pass.

---

## 1. Product overview

| Item | Value |
|---|---|
| Organizers | Damru × Sannidhyam |
| Event dates | **28 Nov 2026** and **29 Nov 2026** |
| Games | **Mafia** (venue **C-011**, max **7** players) and **Prison Escape** (venue **A-401**, max **3** players) |
| Poster timing | 12:00 PM – 5:30 PM printed; the confirmed last slot is **5:00–5:50 PM** (organizer decision, see section 18) |
| Slot length | 50 minutes game + 10 minutes cleaning/reset |
| Slots per day per game | 6 → 12:00, 1:00, 2:00, 3:00, 4:00, 5:00 |
| Total bookable slots | 6 slots × 2 days × 2 games = **24** |
| Audience | College students, mostly opening the link on phones (shared via WhatsApp) |
| Timezone | **Asia/Kolkata (IST, UTC+05:30)** for everything |

### Core model (important, read twice)

- **One slot = one room = one team** for that game. Each (game, date, slot) holds **at most one team**.
- A team has **up to `maxTeamSize` players** (**7 for Mafia**, 3 for Prison Escape).
- A student booking a slot chooses one of two paths:
  - **A. "I have a team"**: they register a complete team and claim the slot (only possible when the slot is empty).
  - **B. "I want to join a team"**: they register alone. The **first** solo person in an empty slot creates an *open team*. Every next solo person who picks that slot is **automatically added to that same team** until it is full.

---

## 2. Poster analysis (design source of truth)

Two posters are supplied as image files. Place them in `/public/posters/mafia.jpeg` and `/public/posters/prison-escape.jpeg`. Crop the two logos (Damru, Sannidhyam) from the posters into `/public/logos/damru.png` and `/public/logos/sannidhyam.png` (or use better originals if the organizers provide them).

### 2.1 Facts printed on the posters

| | Mafia poster | Prison Escape poster |
|---|---|---|
| Header | "DAMRU × SANNIDHYAM Presents" | Damru logo (top-left), Sannidhyam logo (top-right) |
| Title | **MAFIA** | **PRISON ESCAPE** |
| Tagline | *"Trust no one. Suspect everyone."* | none |
| Date | 28 & 29 November 2026 | 28-29 November |
| Time | 12:00 PM – 5:30 PM | 12:00 pm – 5:30 pm |
| Venue | **C-011** | **A-401** |

### 2.2 Visual language: Mafia

Mood: **noir detective / crime-board / casino**. Dark, rainy, dramatic spotlight, torn paper, evidence.

- **Background:** near-black with a faint red cast; a soft conical red/white spotlight falling from the top centre; subtle diagonal rain streaks and floating red embers/dust.
- **Hero art:** a bright red shirt collar and tie with a hand adjusting the tie (flat red illustration, no face).
- **Props / motifs:** two Ace-of-Spades playing cards, a large fingerprint (dark teal-grey), red string pinned across the page (crime board), torn newspaper clippings in corners, a vintage street lamp with warm amber glow, a fedora detective silhouette, scattered blood-drop speckles, faint card suit icons (♠ ♥ ♦ ♣) at low opacity.
- **Panels:** torn **parchment** paper strips with ragged edges and tape pieces holding them; dark-maroon ink text on parchment.
- **Typography:** title = heavy high-contrast serif in dark maroon with slash/cut marks across letters; tagline = flowing handwritten script in cream; info text = rounded hand-written style.
- **Accent:** blood-red label strip with grey-white text for the venue.

### 2.3 Visual language: Prison Escape

Mood: **stark, high-contrast, silhouette, prison-cell light bars**. Minimal and heavy.

- **Background:** matte black **grainy paper texture**.
- **Hero art:** a tall rectangle of light bars (cell window) with a **silhouette of a man standing behind the bars**; long diagonal bands of light and shadow across the floor in cream-on-black, converging in perspective.
- **Title:** huge, bold, condensed block letters in **cream**, slightly rotated/perspective-skewed, with a hard dark offset shadow and distressed print texture.
- **Info block:** three rows (Date, Venue, Timings), each with a **gold** line icon (calendar, location pin, clock) and thin gold double rules above and below each row.
- **Logos:** Damru = cream circle with maroon logo; Sannidhyam = deep green circle with gold tree.

### 2.4 Design tokens

> Colours are visually matched to the posters. Builder: define these as CSS variables exactly, scoped by `[data-theme="mafia"]` and `[data-theme="prison"]`. The landing page uses both.

```css
/* ========== MAFIA ========== */
[data-theme="mafia"] {
  --bg:            #0A0506;   /* near-black, red tint */
  --bg-elevated:   #150809;
  --blood:         #E5160E;   /* collar red, primary action */
  --blood-bright:  #FF4A3D;   /* small text/links on dark (contrast) */
  --maroon:        #7A0F10;   /* ink on parchment, title colour */
  --parchment:     #E9D3A4;   /* torn-paper panels */
  --parchment-dk:  #C7A972;
  --ink:           #2A1410;   /* body text on parchment */
  --amber:         #FFB45A;   /* street-lamp glow, focus rings, hover */
  --smoke:         #B9B1A6;   /* secondary text on dark */
  --success:       #5FBF7A;   /* "joined/confirmed" only */
  --danger:        #FF5A4D;
  --font-display:  "Playfair Display", "Cinzel", serif;        /* weight 900 */
  --font-script:   "Caveat", "Homemade Apple", cursive;        /* tagline */
  --font-label:    "Special Elite", "Courier New", monospace;  /* typewriter labels */
  --font-body:     "Inter", system-ui, sans-serif;
}

/* ========== PRISON ESCAPE ========== */
[data-theme="prison"] {
  --bg:            #121212;   /* grainy black */
  --bg-elevated:   #1B1B1B;
  --cream:         #EAD8B0;   /* title + bars of light */
  --cream-shadow:  #B8A57A;
  --gold:          #C9A24B;   /* icons, rules, primary action border */
  --gold-bright:   #E3BE63;
  --night:         #000000;
  --green-deep:    #14261F;   /* Sannidhyam logo background */
  --smoke:         #A8A296;
  --success:       #7FCB8F;
  --danger:        #FF6B5E;
  --font-display:  "Anton", "Bebas Neue", Impact, sans-serif;
  --font-label:    "Oswald", "Anton", sans-serif;
  --font-body:     "Inter", system-ui, sans-serif;
}
```

Load fonts via `next/font/google` (or self-host). Provide system-font fallbacks so text never disappears while loading.

---

## 3. Tech stack and project structure

Recommended (builder may substitute only if every requirement in sections 7 and 8 is still met):

- **Next.js 14+ (App Router) + TypeScript + Tailwind CSS**
- **Supabase (Postgres)** as the database, accessed **only from server-side route handlers** with the service-role key
- **Zod** for request validation (shared schemas for client + server)
- Deploy: **Vercel** + Supabase free tier is sufficient for this load
- Optional: Upstash Ratelimit for rate limiting

```
/app
  page.tsx                         → Landing (choose game)
  mafia/page.tsx                   → Mafia booking page
  prison-escape/page.tsx           → Prison Escape booking page
  admin/page.tsx                   → Admin dashboard (passcode protected)
  admin/login/page.tsx
  api/slots/route.ts               → GET public slot statuses
  api/bookings/team/route.ts       → POST create team
  api/bookings/join/route.ts       → POST join open team
  api/admin/login/route.ts
  api/admin/bookings/route.ts      → GET list
  api/admin/export/route.ts        → GET CSV
  api/admin/teams/[id]/route.ts    → DELETE team
  api/admin/members/[id]/route.ts  → DELETE solo member
  api/admin/blocks/route.ts        → POST block / DELETE unblock
/lib
  config.ts  slots.ts  validation.ts  db.ts  errors.ts  time.ts  codes.ts
/components
  SlotGrid  SlotCard  BookingDrawer  TeamForm  JoinForm  ConfirmationCard
  DayTabs  GameHero  Logos  ThemeProvider
/public/posters  /public/logos
/supabase/migrations/001_init.sql
```

Environment variables:

```
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=      # server only, NEVER exposed to the browser
ADMIN_PASSCODE=
ADMIN_SESSION_SECRET=           # random 32+ chars, signs the admin cookie
NEXT_PUBLIC_SITE_NAME="Damru × Sannidhyam"
```

---

## 4. Central configuration (`lib/config.ts`)

All business rules live here. **No hard-coded numbers anywhere else.**

```ts
export const TZ = "Asia/Kolkata";
export const TZ_OFFSET = "+05:30";

export const EVENT_DATES = ["2026-11-28", "2026-11-29"] as const;

export const SLOT = {
  firstStartHour: 12,        // 12:00
  count: 6,                  // 12,1,2,3,4,5 → last slot 5:00–5:50 (confirmed by organizers)
  durationMin: 50,
  bufferMin: 10,
  closeMinutesBeforeStart: 0 // booking closes when slot start time is reached
};

export const GAMES = {
  mafia: {
    slug: "mafia",
    name: "Mafia",
    tagline: "Trust no one. Suspect everyone.",
    venue: "C-011",
    maxTeamSize: 7,
    minPreformedTeamSize: 2,
    theme: "mafia",
  },
  prison_escape: {
    slug: "prison-escape",
    name: "Prison Escape",
    tagline: "Can you break out?",        // placeholder, not on the poster; organizers may edit
    venue: "A-401",
    maxTeamSize: 3,
    minPreformedTeamSize: 2,
    theme: "prison",
  },
} as const;

export const RULES = {
  onePhonePerGame: true,        // a phone number may hold only ONE slot per game, but may book BOTH games (one slot in each)
  noPhoneTimeOverlap: true,     // the same phone cannot be in two games at the same date+slot
  allowPartialTeamsToOpenSeats: true, // show the "open remaining seats" checkbox
};
```

Slot table (derived, do not store):

| slotIndex | Start | End (game ends) | Label shown | Room reset until |
|---|---|---|---|---|
| 0 | 12:00 | 12:50 | 12:00 PM – 12:50 PM | 1:00 PM |
| 1 | 13:00 | 13:50 | 1:00 PM – 1:50 PM | 2:00 PM |
| 2 | 14:00 | 14:50 | 2:00 PM – 2:50 PM | 3:00 PM |
| 3 | 15:00 | 15:50 | 3:00 PM – 3:50 PM | 4:00 PM |
| 4 | 16:00 | 16:50 | 4:00 PM – 4:50 PM | 5:00 PM |
| 5 | 17:00 | 17:50 | 5:00 PM – 5:50 PM | 6:00 PM |

**Time handling rules (common bug source):**
- Store `event_date` as a Postgres `date` and `slot_index` as a small integer. Never store slot times as strings.
- Compute a slot's start instant as `` `${date}T${hh}:00:00+05:30` ``. **Never** parse `"YYYY-MM-DD"` with `new Date()` and local time.
- "Is this slot in the past/closed?" is decided **on the server using server time**, never the client clock.

---

## 5. Slot status model

Derived from DB state; one function `getSlotStatus()` used by both the public API and the booking functions:

| Status | Condition | Shown to public as | Clickable? |
|---|---|---|---|
| `closed` | slot start time has passed, **or** the slot is in `blocked_slots` | "Closed" (greyed) | No |
| `available` | no team exists in the slot | "Available" | Yes → both options |
| `open` | team exists, members < max, and `open_to_joiners = true` | "Open: 2/7 joined" (Mafia) / "Open: 2/3 joined" (Prison Escape) | Yes → **only** "Join this team" |
| `booked` | team exists, members < max, `open_to_joiners = false` | "Booked" | No |
| `full` | team exists, members = max | "Full" | No |

Public API returns for each slot **only**: `{ date, slotIndex, status, filled, max }`. No names, phones, team names, or codes.

---

## 6. Booking rules (business logic)

### Path A: "I have a team"
1. Allowed **only if the slot status is `available`**.
2. Required inputs: team name, leader name, leader phone, **other members' names** (names only, no phones).
3. Total team size = 1 (leader) + number of other members. Must satisfy `minPreformedTeamSize ≤ total ≤ maxTeamSize`.
4. If total < max, show the checkbox **"Let other players join our empty seats"** (default **unchecked**). Checked → `open_to_joiners = true` and the slot becomes `open` for solo joiners. Unchecked → slot becomes `booked`. If total = max, the slot is `full`.

### Path B: "I want to join a team"
1. Allowed when slot status is `available` or `open`.
2. Required inputs: name, phone.
3. If the slot is `available` → create an **open team** (`team_type = solo_pool`, `open_to_joiners = true`, auto team name "Open Team") with this person as member #1.
4. If the slot is `open` → add this person to the existing team in the lowest free position.
5. When members reach max → status becomes `full` automatically (derived).
6. Solo joiners are shown on the confirmation screen only their own details and "x of max seats filled". They are **not** shown the other members.

### Cross-cutting rules
- **Phone uniqueness:** one phone = one booking per game (`RULES.onePhonePerGame`) and never two bookings at the same date+slot across games (`RULES.noPhoneTimeOverlap`). Enforced by DB unique indexes.
- Team members entered by name only (no phone) cannot be de-duplicated. This is accepted.
- **Idempotent retry:** if the same phone already has a booking in the **same game, date and slot**, return that existing booking with `alreadyBooked: true` and HTTP 200 instead of an error. This makes double-taps, retries and refreshes safe.
- **Closed windows:** past or blocked slots reject with `SLOT_CLOSED`.
- Booking is final for students (no self-cancel in v1). Only admins can cancel (section 13).
- Each team gets a **booking code**: 6 characters from `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` (no 0/O/1/I), unique.

---

## 7. Database schema (`001_init.sql`)

```sql
create extension if not exists pgcrypto;

create table teams (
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

create table members (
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
create unique index members_game_phone_uq
  on members (game, phone) where phone is not null;

-- same phone cannot be in two games at the same date+slot
create unique index members_time_phone_uq
  on members (event_date, slot_index, phone) where phone is not null;

create table blocked_slots (
  game        text     not null,
  event_date  date     not null,
  slot_index  smallint not null,
  reason      text,
  created_at  timestamptz not null default now(),
  primary key (game, event_date, slot_index)
);

create table audit_log (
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
-- NO policies are created → anon key can read/write nothing.
```

Notes for builder:
- The **unique constraints are the real safety net** against race conditions. Application code must catch unique-violation errors (`23505`) and translate them into the right error code (section 9).
- Max seats per game come from the `position` check. `config.ts` must stay in sync with it.

---

## 8. Booking algorithms (must run inside a single DB transaction)

Implement as **Postgres functions called via `supabase.rpc()`**, or as server-side transactions with equivalent guarantees. All validation is repeated on the server even though the client validates too.

### 8.1 `create_preformed_team(game, date, slotIndex, teamName, leaderName, leaderPhone, memberNames[], openToJoiners)`

1. Re-validate everything (section 11). Reject invalid dates/slots, past slots, blocked slots.
2. If the leader's phone already exists in a booking for the same game+date+slot → return that booking with `alreadyBooked = true`.
3. `INSERT INTO teams (...) ON CONFLICT (game, event_date, slot_index) DO NOTHING RETURNING id`.
   - No row returned → the slot was taken by someone else → error `SLOT_TAKEN`.
4. Insert the leader at position 1 (`role='leader'`) and the other members at positions 2..n (`role='member'`, phone null).
5. If a phone unique index fires → roll back the whole transaction and return `PHONE_ALREADY_BOOKED_GAME` or `PHONE_TIME_CONFLICT`.
6. `open_to_joiners` is stored as `true` only if total < max **and** the checkbox was ticked; otherwise `false`.
7. Return booking summary (code, game, date, slot, team name, filled, max).

### 8.2 `join_open_team(game, date, slotIndex, name, phone)`

1. Re-validate. Reject past/blocked slots.
2. If this phone already exists in a booking for the same game+date+slot → return it with `alreadyBooked = true`.
3. Try to **create** the open team: `INSERT INTO teams (team_type='solo_pool', team_name='Open Team', open_to_joiners=true, ...) ON CONFLICT DO NOTHING RETURNING id`.
   - Row returned → insert this person at **position 1** (`role='solo'`) → done.
4. Otherwise `SELECT ... FROM teams WHERE game=? AND event_date=? AND slot_index=? FOR UPDATE` (row lock).
   - `open_to_joiners = false` → error `SLOT_CLOSED_TO_JOINERS`.
5. Count current members. If `count >= max` → error `SLOT_FULL`.
6. Find the **lowest free position** in `1..max` and insert the member there (`role='solo'`).
   - If `(team_id, position)` unique violation occurs (rare concurrent insert) → retry from step 4 up to 3 times, then `SERVER_ERROR`.
7. Return booking summary including `filled` and `max`.

### 8.3 Concurrency guarantees (must hold)

- 10 simultaneous "create team" requests on one empty slot → **exactly 1** succeeds, 9 get `SLOT_TAKEN`.
- N simultaneous "join" requests on one Mafia slot → **exactly 7** succeed (positions 1-7), the rest get `SLOT_FULL`. For Prison Escape → **exactly 3**.
- A "create team" racing a "join" on an empty slot → exactly one creates the team; the loser either gets `SLOT_TAKEN` (team creator lost), or is added as a joiner if the team is open, or gets `SLOT_CLOSED_TO_JOINERS`.

---

## 9. API contract

All responses are JSON. All write endpoints are `POST` with `Content-Type: application/json`. Never cache (`Cache-Control: no-store`).

**Error shape (all endpoints):**
```json
{ "ok": false, "error": { "code": "SLOT_TAKEN", "message": "Someone just booked this slot.", "fields": { "leaderPhone": "Enter a valid 10-digit mobile number" } } }
```

| Code | HTTP | When | UI behaviour |
|---|---|---|---|
| `VALIDATION_ERROR` | 400 | Bad input (`fields` filled) | Show inline field errors |
| `SLOT_CLOSED` | 409 | Slot past or blocked | Message + refresh grid |
| `SLOT_TAKEN` | 409 | Path A and slot no longer empty | "Someone just took this slot." Refresh grid, close drawer |
| `SLOT_CLOSED_TO_JOINERS` | 409 | Path B and the team is not open | Message + refresh grid |
| `SLOT_FULL` | 409 | Path B and team is full | "This team just filled up." Refresh grid |
| `PHONE_ALREADY_BOOKED_GAME` | 409 | Same phone has a different booking in this game | "This number already has a booking for {game}." |
| `PHONE_TIME_CONFLICT` | 409 | Same phone has another game at the same date+slot | "This number is already booked at this time in another game." |
| `RATE_LIMITED` | 429 | Too many attempts | "Too many attempts. Please wait a minute." |
| `SERVER_ERROR` | 500 | Anything else | Generic retry message; **never expose stack traces** |

### `GET /api/slots?game=mafia|prison_escape`
```json
{
  "ok": true,
  "serverTime": "2026-11-28T06:14:00.000Z",
  "game": "mafia",
  "maxTeamSize": 7,
  "days": [
    { "date": "2026-11-28", "slots": [
      { "slotIndex": 0, "status": "open", "filled": 2, "max": 7 },
      { "slotIndex": 1, "status": "available", "filled": 0, "max": 7 }
    ]}
  ]
}
```
Always returns all 6 slots × 2 days (24 entries across the game).

### `POST /api/bookings/team`
```json
{
  "game": "mafia", "date": "2026-11-28", "slotIndex": 1,
  "teamName": "Night Owls", "leaderName": "Aman Verma", "leaderPhone": "9876543210",
  "memberNames": ["Riya Sharma", "Karan Singh"],
  "openToJoiners": true,
  "website": ""                      // honeypot, must be empty
}
```
Success `201`:
```json
{ "ok": true, "alreadyBooked": false,
  "booking": { "code": "K7PQ4M", "game": "mafia", "date": "2026-11-28", "slotIndex": 1,
               "slotLabel": "1:00 PM – 1:50 PM", "venue": "C-011",
               "teamType": "preformed", "teamName": "Night Owls",
               "filled": 3, "max": 7, "openToJoiners": true } }
```

### `POST /api/bookings/join`
```json
{ "game": "prison_escape", "date": "2026-11-29", "slotIndex": 3,
  "name": "Riya Sharma", "phone": "9876543210", "website": "" }
```
Success `201` (or `200` with `alreadyBooked: true`), same `booking` shape; `teamType: "solo_pool"`, `teamName: "Open Team"`.

### Admin endpoints (all require valid admin cookie, else `401`)
- `POST /api/admin/login` `{ passcode }` → sets cookie
- `GET /api/admin/bookings?game=&date=` → full details incl. names/phones
- `GET /api/admin/export?game=&date=` → CSV download
- `DELETE /api/admin/teams/:id` → deletes team and all its members
- `DELETE /api/admin/members/:id` → only for `role='solo'` members; if the team becomes empty, delete the team
- `POST /api/admin/blocks` `{ game, date, slotIndex, reason? }` / `DELETE /api/admin/blocks` same body

---

## 10. Pages and UX

### 10.1 Global
- **Mobile-first**, design for 360 px wide first, scale up. No horizontal scrolling at any width.
- Header on every page: Damru logo (left), Sannidhyam logo (right), event name "Damru × Sannidhyam" in the centre or below on small screens.
- Footer: "Pre-registration for 28 & 29 Nov 2026". Link to admin is **not** shown publicly.
- Accessibility: every control keyboard reachable, visible focus ring (amber in Mafia, gold in Prison), tap targets ≥ 44 px, text contrast ≥ 4.5:1, respect `prefers-reduced-motion` (turn off rain, embers, bar animations).
- Status is never conveyed by colour alone, always with text/icon.

### 10.2 Landing `/`
- Split hero: **left half Mafia** (red/black noir, tie-and-hand art or poster crop), **right half Prison Escape** (black/cream light-bars). On mobile they **stack vertically**, each full-width card.
- Each half shows: game title, tagline (Mafia only by default), date "28 & 29 Nov 2026", venue, "Max {n} players per team", and a big **"Book a slot"** button.
- Optional: tap on a poster thumbnail opens a lightbox with the full poster image.

### 10.3 Game page `/mafia` and `/prison-escape`
Rendered by one shared component, themed through `data-theme`.

1. **Hero:** title, tagline, three info rows (Date: 28-29 Nov 2026 · Venue · Timings 12:00 PM – 5:30 PM as on the poster), team-size chip ("Teams of up to 7" on Mafia, "up to 3" on Prison Escape), note "50 min game + 10 min room reset".
2. **How it works** (3 short steps): Pick a slot → Choose "I have a team" or "Join a team" → Get your booking code.
3. **Day tabs:** `28 Nov` | `29 Nov` (default = first date not yet fully past).
4. **Slot grid:** 6 cards (2 columns on mobile, 3 on desktop). Each card shows time range, status label, and for `open` slots a seat indicator ("2/7" on Mafia or "2/3" on Prison Escape, with filled dots).
5. **Booking drawer / modal** (bottom sheet on mobile, centred modal on desktop) opens on click of a clickable slot:
   - Header: game, date, time, venue.
   - **Slot `available`** → two big choices: **"I have a team"** and **"I want to join a team"**.
   - **Slot `open`** → only **"Join this team (2/7 joined)"**; the "I have a team" choice is shown disabled with the text "A team is already forming in this slot".
   - Selecting a choice shows the matching form (section 11).
   - Submit button shows a spinner and is **disabled while the request is in flight** (prevents double submit).
6. **Confirmation screen** (inside the drawer, not a new URL): big success state, booking code, game, date, time range, venue, team name, seats filled "x of max", and the line "Take a screenshot of this screen." Buttons: "Done" and "Book another slot".
7. **Live data:** fetch `/api/slots` on load, **poll every 10 s**, and refetch on tab focus and after any 409 error. While a drawer is open, if the slot's status changes under the user, show a banner "This slot just changed" and re-evaluate which options are allowed.
8. **States:** loading skeletons, empty/error state with "Retry", offline notice.

### 10.4 Slot card visuals

**Mafia:** each slot is a pinned **case-file index card** (parchment, taped corner, slight random tilt ±1.5°). Statuses are rubber-stamp style:
- Available = red stamp "OPEN SLOT"
- Open = amber stamp "JOIN" with seat dots
- Booked / Full = diagonal stamp "TAKEN" / "FULL", card dimmed
- Closed = greyed card, "CLOSED"
Hover/focus: amber street-lamp glow. A red string SVG connects sections decoratively.

**Prison Escape:** each slot is a **cell door** panel (dark card with vertical bar pattern). Statuses are engraved plates:
- Available = gold plate "AVAILABLE"
- Open = cream plate "JOIN" + seat pips
- Booked / Full = bars "close" over the card, plate "LOCKED"
- Closed = faded, "CLOSED"
Hover/focus: cream light-bar sweep across the card. Hero has the diagonal light bands and prisoner silhouette.

Keep decorative animation light (CSS only), no heavy video/canvas, so pages stay fast on cheap phones.

---

## 11. Forms and validation

Validate on the client (instant feedback) **and** on the server (authoritative) with the same Zod schemas.

### 11.1 Normalisation
- All text: trim, collapse inner whitespace to single spaces.
- Phone: remove spaces, dashes, brackets; strip a leading `+91`, `91` (when 12 digits) or `0` (when 11 digits). Result must match `^[6-9]\d{9}$`. Store the 10-digit form only.

### 11.2 Field rules

| Field | Rule | Error message |
|---|---|---|
| Person name (leader, members, solo) | 2-50 chars; Unicode letters, spaces, `.` `'` `-` only (`/^[\p{L}][\p{L}\p{M} .'-]{1,49}$/u`) | "Enter a valid name (letters only)" |
| Team name | 2-40 chars; letters, digits, spaces, `& ' - . ! _` | "Team name must be 2-40 characters" |
| Phone | as above | "Enter a valid 10-digit mobile number" |
| Other members | count between `minPreformedTeamSize-1` and `maxTeamSize-1`; names unique within the team, case-insensitive; leader name must not duplicate a member | "Duplicate name in team" |
| `game` | one of the two enums | n/a |
| `date` | one of `EVENT_DATES` | n/a |
| `slotIndex` | integer 0..5 | n/a |
| `openToJoiners` | boolean; forced `false` when team is already full | n/a |
| `website` (honeypot) | must be empty; if filled, return a fake success `201` without writing anything | n/a |

### 11.3 "I have a team" form (field order)
1. Team name
2. Leader name
3. Leader phone number
4. Other team members: a dynamic list of **name-only** inputs; "+ Add member" and "remove" buttons. Number of inputs is capped at `maxTeamSize - 1` (Mafia 6, Prison Escape 2). A live counter shows "Team size: 3 / 7" (Mafia) or "2 / 3" (Prison Escape).
5. Checkbox "Let other players join our empty seats", only visible if team size < max, default unchecked.
6. Submit: "Confirm booking".

### 11.4 "Join a team" form
1. Your name
2. Your phone number
3. Info line: "You'll be placed in this slot's team. Teammates are matched automatically."
4. Submit: "Join team".

### 11.5 UX details
- Inline errors under each field; focus the first invalid field on submit.
- Use `inputmode="tel"` and `autocomplete="tel"` on phone, `autocomplete="name"` on person name.
- Do not clear the form on a recoverable error (e.g., network failure).
- Never use `alert()`.

---

## 12. Edge cases and required decisions

| # | Situation | Required behaviour |
|---|---|---|
| 1 | Two people open the same empty slot; one books first | Second gets `SLOT_TAKEN` (Path A) or is added (Path B if team is open); grid refreshes |
| 2 | User keeps drawer open for 10 minutes, slot fills meanwhile | Server rejects with the correct code; UI shows message and refreshed state |
| 3 | User double-taps submit / refreshes after submit | Button disabled; if the retry hits the server, `alreadyBooked: true` returns the original booking |
| 4 | Same phone tries a second slot in the same game | `PHONE_ALREADY_BOOKED_GAME` |
| 5 | Same phone tries the other game at the **same** date+slot | `PHONE_TIME_CONFLICT` |
| 6 | Same phone books Mafia at 12 PM and Prison Escape at 1 PM | Allowed |
| 7 | Slot start time has passed | Card shows "Closed"; server rejects with `SLOT_CLOSED` |
| 8 | Server runs in UTC | All slot-time logic still uses IST (section 4) |
| 9 | Team of exactly max size | Slot becomes `full` immediately; checkbox hidden |
| 10 | Team below max, checkbox unchecked | Slot status `booked`; solo joiners cannot enter |
| 11 | Solo pool reaches max | Status `full` automatically |
| 12 | Admin removes a solo member from a full team | Seat freed; status returns to `open`; next joiner takes the lowest free position |
| 13 | Admin deletes a team | Members cascade-deleted; slot returns to `available` |
| 14 | Name with emoji, HTML, or script tags | Rejected by validation; all output is escaped by default (React) |
| 15 | Wrong game/date/slot values sent directly to API | `VALIDATION_ERROR` |
| 16 | Phone entered as `+91 98765-43210` | Normalised to `9876543210` |
| 17 | Network failure mid-submit | Show retry; the retry is safe due to idempotency rule |
| 18 | Back button after confirmation | Drawer state is not persisted; user simply sees the grid |
| 19 | User opens `/mafia` before any data loads | Skeleton cards; no flash of wrong statuses |
| 20 | Bots filling the form | Honeypot + rate limit; phone unique indexes limit damage |

---

## 13. Admin panel (`/admin`)

Purpose: organizers see who is coming and fix problems. **Keep it simple.**

- **Login:** single shared passcode (`ADMIN_PASSCODE`). Compare in constant time. On success set an `httpOnly`, `Secure`, `SameSite=Strict` cookie containing an HMAC-signed token (signed with `ADMIN_SESSION_SECRET`), expiry 8 hours. Rate-limit login to 5 attempts/minute/IP. Mark admin pages `noindex`.
- **Dashboard:** filter by game and date. Table sorted by slot: `Slot | Status | Team name | Type | Members (name, role, phone) | Booking code | Created`. Empty slots shown as "Empty". Summary chips: total teams, total players, open (incomplete) teams.
- **Highlight** open/incomplete teams so organizers can see which slots still need players.
- **Actions:** delete team (confirm dialog), remove a solo member (confirm dialog), block/unblock a slot (optional reason). Every action writes to `audit_log`.
- **Export CSV:** columns `game,date,slot,team_name,team_type,role,name,phone,booking_code`.
- Admin pages show full phone numbers; this data never leaves admin routes.

---

## 14. Security and anti-abuse

1. Service-role key only on the server. Row Level Security enabled with **no** public policies.
2. Every query uses parameterised statements (no string-built SQL).
3. Public API returns no personal data. The CSV and admin list require the admin cookie.
4. Rate limit booking endpoints: 10 requests/min/IP (Upstash Ratelimit or equivalent). If a limiter is unavailable, the DB unique constraints and honeypot remain the protection.
5. Honeypot field named `website` hidden from humans (off-screen, `tabindex=-1`, `autocomplete=off`, `aria-hidden`).
6. Security headers: `Content-Security-Policy` (self + fonts), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`.
7. Do not log phone numbers in application logs.
8. Return generic messages for server errors; no stack traces.

---

## 15. Performance and quality bar

- Lighthouse mobile ≥ 90 for Performance and Accessibility on the landing and game pages.
- Compress poster images (WebP/AVIF via `next/image`), lazy-load decorative art.
- No layout shift when fonts load (`next/font`, `display: swap`).
- Works on Android Chrome and iOS Safari, minimum width 360 px.

---

## 16. Acceptance tests (builder must run and report)

**Functional**
1. Landing shows both games; each link opens the correct themed page.
2. Each game page shows 2 days × 6 slots with the exact labels from section 4.
3. Mafia page shows venue C-011 and "up to 7"; Prison Escape shows A-401 and "up to 3".
4. Path A with valid data creates the booking and shows a 6-character code; the slot becomes `booked` (checkbox off) or `open` (checkbox on) or `full` (team at max).
5. Path A is impossible on a non-empty slot (UI blocks, server returns `SLOT_TAKEN`).
6. Path B on an empty slot creates an open team; the second joiner on that slot is added to the same team; the grid shows `2/7` (Mafia) or `2/3` (Prison Escape).
7. Mafia fills at exactly 7 joiners; Prison Escape at exactly 3; the next attempt returns `SLOT_FULL`.
8. A pre-formed team with the "open seats" box ticked accepts solo joiners up to max; with the box unticked it rejects them with `SLOT_CLOSED_TO_JOINERS`.
9. Duplicate phone in the same game → `PHONE_ALREADY_BOOKED_GAME`; same date+slot across games → `PHONE_TIME_CONFLICT`; same phone retried on the same slot → `alreadyBooked: true`, no duplicate row.
10. Validation: invalid phone, 1-character name, duplicate member names, too many members, bad date/slot, all rejected with correct messages on both client and server.
11. Public `/api/slots` response contains no names, phones, codes or team names.

**Concurrency (script with parallel requests)**
12. 10 parallel Path A requests (different phones) on one empty slot → exactly 1 `201`, 9 × `SLOT_TAKEN`.
13. 15 parallel join requests (different phones) on one empty Mafia slot → exactly 7 succeed, 8 × `SLOT_FULL`; 10 parallel on a Prison Escape slot → exactly 3 succeed, 7 × `SLOT_FULL`.
14. DB inspection after tests: no team has more members than its max, no duplicate `(team_id, position)`, no phone appears twice per game.

**Time**
15. With server clock set to 28 Nov 2026 12:30 IST, slot 0 on 28 Nov is `closed` and rejects bookings; slot 1 is bookable. Behaviour is identical when the server timezone is UTC.

**Admin**
16. Wrong passcode rejected; correct passcode sets cookie; admin routes return 401 without it.
17. Deleting a team frees the slot; removing a solo member frees a seat; blocking a slot makes it `closed` publicly; CSV export matches the dashboard.

**UI / quality**
18. Both themes match the poster palette and motifs (section 2). No horizontal scroll at 360 px.
19. Keyboard-only user can complete a booking. Reduced-motion disables animations.
20. Double-tapping Submit creates only one booking.

---

## 17. Suggested build order

1. Project setup, tokens, fonts, `config.ts`, `slots.ts`, `time.ts` (with unit tests for IST logic).
2. DB migration + RPC functions + concurrency test script.
3. `GET /api/slots` and the booking endpoints with Zod validation and error mapping.
4. Shared game page: hero, day tabs, slot grid, drawer, both forms, confirmation.
5. Theme the two pages (Mafia first, then Prison Escape) and the landing page.
6. Admin login, dashboard, delete/remove/block, CSV.
7. Security headers, rate limiting, accessibility pass, performance pass.
8. Run the section 16 tests, fix, and report.

---

## 18. Confirmed decisions and remaining defaults

**Confirmed by organizers (do not change):**
1. **Last slot is 5:00–5:50 PM.** Build all 6 slots per day (12, 1, 2, 3, 4, 5). The poster's "5:30 PM" is just the printed end time.
2. **One team per slot** for each game (one room, one team).
3. **Team size limits: Mafia = 7 players, Prison Escape = 3 players.**
4. **Full team books the whole slot.** If a team registers with the maximum number of players (7 for Mafia, 3 for Prison Escape), the slot immediately becomes `full` and nobody else can join it.
5. **Solo joiners must give a phone number** (required for every solo joiner).
6. **One slot per phone number per game, but the same number may book both games.** A number can hold one Mafia slot and one Prison Escape slot. The only extra block is physical: the same number cannot hold both games at the *same date and time* (`PHONE_TIME_CONFLICT`).

**Defaults the builder should implement (kept configurable):**
- **Minimum pre-formed team size:** 2 (leader + at least 1 member). Change `minPreformedTeamSize` if needed.
- **Partial teams and solo joiners:** a team below max stays closed to outsiders **unless** the leader ticks "Let other players join our empty seats".
- **Cancellations:** v1 has admin-only cancellation. Student self-cancel (booking code + phone) can be a v2 add-on.
- **Prison Escape tagline:** the poster has none. "Can you break out?" is a placeholder.
- **Game name:** poster says "MAFIA"; the site uses "Mafia" (not "Mafia Escape").

## 19. Out of scope for v1

User accounts/OTP login, payments, email/SMS/WhatsApp notifications, waitlists, self-service cancellation, multiple rooms per game, multi-language UI.
