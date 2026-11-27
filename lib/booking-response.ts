import { GAMES, type EventDate, type GameKey } from "./config";
import type { RpcBookingPayload, RpcBookingResult } from "./db";
import { apiError, apiSuccess } from "./errors";
import { getSlotDefinition } from "./time";

export interface PublicBookingConfirmation extends RpcBookingPayload {
  slotLabel: string;
  venue: string;
}

export function enrichBooking(booking: RpcBookingPayload): PublicBookingConfirmation {
  return {
    ...booking,
    slotLabel: getSlotDefinition(booking.game, booking.date, booking.slotIndex).label,
    venue: GAMES[booking.game].venue,
  };
}

export function fakeHoneypotSuccess(params: {
  game: GameKey;
  date: EventDate;
  slotIndex: number;
  teamType: "preformed" | "solo_pool";
  teamName: string;
  filled: number;
  openToJoiners: boolean;
}) {
  const cfg = GAMES[params.game];
  return apiSuccess(
    {
      ok: true,
      alreadyBooked: false,
      booking: {
        code: "K7PQ4M",
        game: params.game,
        date: params.date,
        slotIndex: params.slotIndex,
        slotLabel: getSlotDefinition(params.game, params.date, params.slotIndex).label,
        venue: cfg.venue,
        teamType: params.teamType,
        teamName: params.teamName,
        filled: params.filled,
        max: cfg.maxTeamSize,
        openToJoiners: params.openToJoiners,
      },
    },
    201,
  );
}

export function mapRpcResultToResponse(res: RpcBookingResult, game: GameKey) {
  if (res.ok) {
    return apiSuccess(
      {
        ok: true,
        alreadyBooked: res.alreadyBooked,
        booking: enrichBooking(res.booking),
      },
      res.alreadyBooked ? 200 : 201,
    );
  }

  const gameName = GAMES[game].name;
  switch (res.code) {
    case "VALIDATION_ERROR":
      return apiError("VALIDATION_ERROR", res.message ?? "Invalid booking details.");
    case "SLOT_CLOSED":
      return apiError("SLOT_CLOSED", "This slot is closed.");
    case "SLOT_TAKEN":
      return apiError("SLOT_TAKEN", "Someone just took this slot.");
    case "SLOT_CLOSED_TO_JOINERS":
      return apiError("SLOT_CLOSED_TO_JOINERS", "This team is not open for solo joiners.");
    case "SLOT_FULL":
      return apiError("SLOT_FULL", "This team just filled up.");
    case "PHONE_ALREADY_BOOKED_GAME":
      return apiError(
        "PHONE_ALREADY_BOOKED_GAME",
        `This number already has a booking for ${gameName}.`,
      );
    case "PHONE_TIME_CONFLICT":
      return apiError(
        "PHONE_TIME_CONFLICT",
        "This number is already booked at this time in another game.",
      );
    default:
      return apiError("SERVER_ERROR", "Something went wrong. Please try again.");
  }
}
