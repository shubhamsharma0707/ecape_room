import { z } from "zod";
import { EVENT_DATES, GAMES, type GameKey } from "./config";
import { getSlotCount } from "./time";

export function normalizeText(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

export function normalizePhone(value: string): string {
  const cleaned = value.replace(/[\s\-()]/g, "");
  if (cleaned.startsWith("+91")) {
    return cleaned.slice(3);
  }
  if (cleaned.length === 12 && cleaned.startsWith("91")) {
    return cleaned.slice(2);
  }
  if (cleaned.length === 11 && cleaned.startsWith("0")) {
    return cleaned.slice(1);
  }
  return cleaned;
}

export const PERSON_NAME_REGEX = /^[\p{L}][\p{L}\p{M} .'-]{1,49}$/u;
export const TEAM_NAME_REGEX = /^[\p{L}\p{N} &'.!_-]{2,40}$/u;
export const INDIAN_PHONE_REGEX = /^[6-9]\d{9}$/;

export const gameSchema = z.enum(["mafia", "prison_escape"]);
export const eventDateSchema = z.enum(EVENT_DATES);
export const slotIndexSchema = z.number().int().min(0).max(7);

function addInvalidSlotIssue(game: GameKey, date: (typeof EVENT_DATES)[number], slotIndex: number, ctx: z.RefinementCtx) {
  if (slotIndex >= getSlotCount(game, date)) {
    ctx.addIssue({
      code: "custom",
      path: ["slotIndex"],
      message: "Choose a valid slot for this game and date",
    });
  }
}

export const personNameSchema = z
  .string()
  .transform(normalizeText)
  .refine(
    (val) => val.length >= 2 && val.length <= 50 && PERSON_NAME_REGEX.test(val),
    { message: "Enter a valid name (letters only)" },
  );

export const teamNameSchema = z
  .string()
  .transform(normalizeText)
  .refine(
    (val) => val.length >= 2 && val.length <= 40 && TEAM_NAME_REGEX.test(val),
    { message: "Team name must be 2-40 characters" },
  );

export const phoneSchema = z
  .string()
  .transform(normalizePhone)
  .refine((val) => INDIAN_PHONE_REGEX.test(val), {
    message: "Enter a valid 10-digit mobile number",
  });

export const createTeamSchema = z
  .object({
    game: gameSchema,
    date: eventDateSchema,
    slotIndex: slotIndexSchema,
    teamName: teamNameSchema,
    leaderName: personNameSchema,
    leaderPhone: phoneSchema,
    memberNames: z.array(personNameSchema),
    openToJoiners: z.boolean().default(false),
    website: z.string().optional().default(""),
  })
  .superRefine((data, ctx) => {
    const cfg = GAMES[data.game as GameKey];
    addInvalidSlotIssue(data.game as GameKey, data.date, data.slotIndex, ctx);
    const minOthers = cfg.minPreformedTeamSize - 1;
    const maxOthers = cfg.maxTeamSize - 1;

    if (data.memberNames.length < minOthers) {
      ctx.addIssue({
        code: "custom",
        path: ["memberNames"],
        message: `Add at least ${minOthers} other member${minOthers === 1 ? "" : "s"}`,
      });
    } else if (data.memberNames.length > maxOthers) {
      ctx.addIssue({
        code: "custom",
        path: ["memberNames"],
        message: `Maximum ${maxOthers} other members allowed for ${cfg.name}`,
      });
    }

    const seen = new Set<string>();
    seen.add(data.leaderName.toLowerCase());

    data.memberNames.forEach((name, idx) => {
      const lower = name.toLowerCase();
      if (seen.has(lower)) {
        ctx.addIssue({
          code: "custom",
          path: ["memberNames", idx],
          message: "Duplicate name in team",
        });
      } else {
        seen.add(lower);
      }
    });
  })
  .transform((data) => {
    const cfg = GAMES[data.game as GameKey];
    const total = 1 + data.memberNames.length;
    return {
      ...data,
      openToJoiners: total < cfg.maxTeamSize ? data.openToJoiners : false,
    };
  });

export const joinTeamSchema = z.object({
  game: gameSchema,
  date: eventDateSchema,
  slotIndex: slotIndexSchema,
  name: personNameSchema,
  phone: phoneSchema,
  website: z.string().optional().default(""),
}).superRefine((data, ctx) => {
  addInvalidSlotIssue(data.game as GameKey, data.date, data.slotIndex, ctx);
});

export function zodIssuesToFields(issues: z.ZodIssue[]): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "_form";
    if (!fields[key]) {
      fields[key] = issue.message;
    }
  }
  return fields;
}
