"use client";

import Image from "next/image";
import { useState } from "react";
import { Calendar, Clock, MapPin, Users, X, Expand } from "lucide-react";
import { GAMES, type GameKey } from "@/lib/config";
import { MafiaTieArt, PrisonerCellArt } from "./GameArt";

export function GameHero({ game }: { game: GameKey }) {
  const cfg = GAMES[game];
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const posterSrc = game === "mafia" ? "/posters/mafia.jpeg" : "/posters/prison-escape.jpeg";

  return (
    <>
      {game === "mafia" ? (
        <section className="relative overflow-hidden border-b border-[#7A0F10]/50 px-4 pb-8 pt-6">
          {/* Conical spotlight + rain + embers */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 65% 55% at 50% 0%, rgba(229,22,14,0.22), rgba(255,180,90,0.06) 45%, transparent 75%)",
            }}
          />
          <div aria-hidden="true" className="mafia-rain pointer-events-none absolute inset-0 opacity-70" />
          <div aria-hidden="true" className="mafia-embers pointer-events-none absolute inset-0" />
          <div className="mafia-fingerprint pointer-events-none absolute -right-16 top-32 h-72 w-72 opacity-30 sm:right-8 sm:h-96 sm:w-96" aria-hidden="true" />
          <MafiaTieArt className="pointer-events-none absolute -right-24 top-28 h-[400px] w-[360px] opacity-25 drop-shadow-[0_0_38px_rgba(229,22,14,.4)] sm:right-12 sm:top-16 sm:h-[500px] sm:w-[470px]" />

          {/* Faint card suits + red crime-board string */}
          <svg
            aria-hidden="true"
            viewBox="0 0 800 180"
            className="pointer-events-none absolute inset-x-0 top-2 h-28 w-full opacity-60"
            preserveAspectRatio="none"
          >
            <path
              d="M-20,30 Q180,90 400,28 T820,55"
              fill="none"
              stroke="#E5160E"
              strokeWidth="1.5"
              strokeOpacity="0.55"
            />
            <circle cx="180" cy="58" r="4" fill="#FF4A3D" />
            <circle cx="400" cy="28" r="4" fill="#FF4A3D" />
            <circle cx="630" cy="48" r="4" fill="#FF4A3D" />
          </svg>

          <div className="relative z-10 mx-auto flex max-w-4xl flex-col items-center text-center">
            <div className="mb-3 inline-block rounded-xs bg-[var(--parchment)] px-4 py-1 text-xs font-bold uppercase tracking-[0.18em] text-[var(--ink)] shadow-md">
              Damru × Sannidhyam Presents
            </div>

            {/* Torn parchment title strip */}
            <div className="parchment-torn relative px-8 py-3 shadow-[0_10px_28px_rgba(0,0,0,0.7)]">
              <h1
                className="text-5xl font-black uppercase tracking-wider text-[var(--maroon)] sm:text-6xl"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {cfg.name}
              </h1>
            </div>

            <p
              className="mt-3 text-2xl text-[#EAD8B0] sm:text-3xl"
              style={{ fontFamily: "var(--font-script)" }}
            >
              &ldquo;{cfg.tagline}&rdquo;
            </p>

            {/* Poster facts panel */}
            <div className="mafia-facts mt-5 grid w-full max-w-xl grid-cols-1 gap-2 text-xs font-semibold text-[var(--ink)] sm:grid-cols-3 sm:text-sm">
              <span className="mafia-info-strip flex items-center gap-2 rounded-sm bg-[var(--parchment)] px-3 py-2.5 text-left shadow-md">
                <Calendar className="h-4 w-4 text-[var(--maroon)]" aria-hidden="true" />
                <span><small className="block text-[10px] uppercase tracking-widest text-[var(--maroon)]/70">When</small>28 &amp; 29 Nov 2026</span>
              </span>
              <span className="mafia-info-strip flex items-center gap-2 rounded-sm bg-[var(--parchment)] px-3 py-2.5 text-left shadow-md">
                <Clock className="h-4 w-4 text-[var(--maroon)]" aria-hidden="true" />
                <span><small className="block text-[10px] uppercase tracking-widest text-[var(--maroon)]/70">Doors open</small>12:00 PM – 5:30 PM</span>
              </span>
              <span className="mafia-info-strip flex items-center gap-2 rounded-sm bg-[var(--parchment)] px-3 py-2.5 text-left shadow-md">
                <MapPin className="h-4 w-4 text-[var(--maroon)]" aria-hidden="true" />
                <span><small className="block text-[10px] uppercase tracking-widest text-[var(--maroon)]/70">Location</small><b className="rounded-xs bg-[var(--maroon)] px-2 py-0.5 text-[#EFE9DF]">{cfg.venue}</b></span>
              </span>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--amber)]/50 bg-[var(--bg-elevated)] px-3.5 py-1.5 text-xs font-semibold text-[var(--parchment)]">
                <Users className="h-3.5 w-3.5 text-[var(--amber)]" aria-hidden="true" />
                {cfg.minPreformedTeamSize > 2
                  ? `Teams of ${cfg.minPreformedTeamSize}–${cfg.maxTeamSize}`
                  : `Teams of up to ${cfg.maxTeamSize}`}
              </span>
              <span className="rounded-full border border-white/15 bg-black/40 px-3.5 py-1.5 text-xs text-[var(--smoke)]">
                {game === "mafia" ? "30 min game + 10 min room reset" : "50 min game + 10 min room reset"}
              </span>
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-3 py-1 text-xs font-medium text-white hover:bg-white/10"
              >
                <Expand className="h-3.5 w-3.5" aria-hidden="true" />
                View poster
              </button>
            </div>
          </div>
        </section>
      ) : (
        <section className="prison-grain relative overflow-hidden border-b border-[var(--gold)]/30 px-4 pb-8 pt-6">
          {/* Diagonal prison light bars & prisoner silhouette */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-4 top-4 hidden h-64 w-44 opacity-25 sm:block"
            style={{
              backgroundImage:
                "repeating-linear-gradient(90deg, #EAD8B0 0px, #EAD8B0 10px, transparent 10px, transparent 22px)",
            }}
          />
          <div aria-hidden="true" className="prison-light-floor pointer-events-none absolute inset-x-0 bottom-0 h-40 opacity-45" />
          <PrisonerCellArt className="pointer-events-none absolute -right-20 top-12 h-[370px] w-[390px] opacity-35 sm:right-0 sm:top-0 sm:h-[510px] sm:w-[540px] lg:right-[8%]" />

          <div className="relative z-10 mx-auto flex max-w-4xl flex-col items-center text-center">
            <h1
              className="prison-title -skew-y-2 text-5xl uppercase tracking-wider text-[var(--cream)] drop-shadow-[4px_6px_0_#000] sm:text-7xl"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {cfg.name}
            </h1>

            <p className="mt-2 text-sm font-medium tracking-wide text-[var(--smoke)] sm:text-base">
              {cfg.tagline}
            </p>

            {/* Gold double-ruled info rows matching Prison Escape poster */}
            <div className="mt-5 w-full max-w-md divide-y divide-[var(--gold)]/35 border-y border-[var(--gold)]/60 bg-black/35 px-4 text-sm text-[var(--cream)]">
              <div className="flex items-center justify-center gap-2 py-2.5">
                <Calendar className="h-4 w-4 text-[var(--gold)]" aria-hidden="true" />
                <span>Date: 28-29 Nov 2026</span>
              </div>
              <div className="flex items-center justify-center gap-2 py-2.5">
                <MapPin className="h-4 w-4 text-[var(--gold)]" aria-hidden="true" />
                <span>Venue: {cfg.venue}</span>
              </div>
              <div className="flex items-center justify-center gap-2 py-2.5">
                <Clock className="h-4 w-4 text-[var(--gold)]" aria-hidden="true" />
                <span>Timings: 12:00 PM – 5:30 PM</span>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-sm border border-[var(--gold)]/60 bg-[var(--bg-elevated)] px-3.5 py-1.5 text-xs font-semibold text-[var(--cream)]">
                <Users className="h-3.5 w-3.5 text-[var(--gold)]" aria-hidden="true" />
                {cfg.minPreformedTeamSize > 2
                  ? `Teams of ${cfg.minPreformedTeamSize}–${cfg.maxTeamSize}`
                  : `Teams of up to ${cfg.maxTeamSize}`}
              </span>
              <span className="rounded-sm border border-white/15 bg-black/40 px-3.5 py-1.5 text-xs text-[var(--smoke)]">
                50 min game + 10 min room reset
              </span>
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-sm border border-[var(--gold)]/40 bg-black/40 px-3 py-1 text-xs font-medium text-[var(--cream)] hover:bg-[var(--gold)]/15"
              >
                <Expand className="h-3.5 w-3.5" aria-hidden="true" />
                View poster
              </button>
            </div>
          </div>
        </section>
      )}

      {/* How it works (3 short steps) */}
      <section aria-label="How it works" className="mx-auto w-full max-w-4xl px-4 pt-6">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {[
            { step: "1", title: "Pick a slot", desc: "Choose 28 or 29 Nov and an open time." },
            { step: "2", title: "Team or solo", desc: "Book with your team or join an open team." },
            { step: "3", title: "Save your code", desc: "Get your 6-character booking code instantly." },
          ].map((item) => (
            <div
              key={item.step}
              className={`flex items-start gap-2.5 rounded-md border p-3 text-xs ${
                game === "mafia"
                  ? "border-[var(--maroon)]/45 bg-[var(--bg-elevated)]"
                  : "border-[var(--gold)]/25 bg-[var(--bg-elevated)]"
              }`}
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  game === "mafia"
                    ? "bg-[var(--blood)] text-white"
                    : "bg-[var(--gold)] text-[var(--night)]"
                }`}
              >
                {item.step}
              </span>
              <div>
                <p className="font-bold text-white">{item.title}</p>
                <p className="text-[var(--smoke)]">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Poster Lightbox */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${cfg.name} poster`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <div className="relative max-h-[90vh] max-w-md" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Close poster"
              className="absolute -right-2 -top-2 z-10 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-black/90 text-white ring-1 ring-white/30"
            >
              <X className="h-5 w-5" />
            </button>
            <Image
              src={posterSrc}
              alt={`${cfg.name} official poster`}
              width={600}
              height={900}
              className="max-h-[85vh] w-auto rounded-lg object-contain shadow-2xl"
            />
          </div>
        </div>
      )}
    </>
  );
}
