import type { Metadata } from "next";
import { GameBookingClient } from "@/components/GameBookingClient";
import { GAMES } from "@/lib/config";

export const metadata: Metadata = {
  title: `${GAMES.mafia.name} (${GAMES.mafia.venue}) — Damru × Sannidhyam`,
  description: `Pre-register for ${GAMES.mafia.name} at ${GAMES.mafia.venue} on 28 & 29 Nov 2026. Teams of ${GAMES.mafia.minPreformedTeamSize}-${GAMES.mafia.maxTeamSize}.`,
};

export default function MafiaPage() {
  return <GameBookingClient game="mafia" />;
}
