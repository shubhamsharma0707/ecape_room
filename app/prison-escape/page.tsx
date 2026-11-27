import type { Metadata } from "next";
import { GameBookingClient } from "@/components/GameBookingClient";
import { GAMES } from "@/lib/config";

export const metadata: Metadata = {
  title: `${GAMES.prison_escape.name} (${GAMES.prison_escape.venue}) — Damru × Sannidhyam`,
  description: `Pre-register for ${GAMES.prison_escape.name} at ${GAMES.prison_escape.venue} on 28 & 29 Nov 2026. Teams of up to ${GAMES.prison_escape.maxTeamSize}.`,
};

export default function PrisonEscapePage() {
  return <GameBookingClient game="prison_escape" />;
}
