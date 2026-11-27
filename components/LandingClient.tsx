"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Calendar, MapPin, Users, ArrowRight, Expand, X } from "lucide-react";
import { GAMES } from "@/lib/config";
import { MafiaTieArt, PrisonerCellArt } from "./GameArt";

export function LandingClient() {
  const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(null);

  return (
    <>
      <main className="flex-1">
        <section className="relative overflow-hidden px-5 pb-7 pt-9 text-center sm:pt-12">
          <div className="landing-spotlight pointer-events-none absolute inset-0" aria-hidden="true" />
          <p className="relative text-[10px] font-bold uppercase tracking-[0.35em] text-[#C9A24B] sm:text-xs">
            Damru × Sannidhyam · Campus Escape Weekend
          </p>
          <h1 className="relative mt-3 font-[var(--font-display)] text-3xl font-black tracking-tight text-[#F1E4CB] sm:text-5xl">
            Choose your way out.
          </h1>
          <p className="relative mx-auto mt-2 max-w-xl text-sm text-[#A8A296] sm:text-base">
            Two worlds. One weekend. Pick your game and claim a place inside.
          </p>
        </section>

        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-px overflow-hidden border-y border-white/10 bg-white/10 lg:grid-cols-2">
          {/* LEFT HALF: MAFIA */}
          <section
            data-theme="mafia"
            aria-label={GAMES.mafia.name}
            className="mafia-landing-card relative flex min-h-[520px] flex-col justify-between overflow-hidden bg-[var(--bg)] p-6 text-[var(--smoke)] sm:p-9 md:min-h-[640px] md:p-12"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(ellipse 75% 60% at 50% 0%, rgba(229,22,14,0.22), transparent 72%)",
              }}
            />
            <div aria-hidden="true" className="mafia-rain pointer-events-none absolute inset-0 opacity-60" />
            <div aria-hidden="true" className="mafia-fingerprint pointer-events-none absolute -right-10 top-24 h-72 w-72 opacity-35 sm:right-8 sm:top-32" />
            <MafiaTieArt className="pointer-events-none absolute -right-12 top-24 h-[340px] w-[260px] opacity-35 drop-shadow-[0_0_34px_rgba(229,22,14,.32)] sm:right-8 sm:top-28 sm:h-[430px] sm:w-[340px] lg:right-14 lg:top-24" />

            <div className="relative z-10 flex flex-col items-start gap-4 sm:max-w-[70%]">
              <div className="flex w-full items-start justify-between gap-4">
                <div>
                  <span className="inline-block rounded-xs bg-[var(--parchment)] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--ink)]">
                    Damru × Sannidhyam
                  </span>
                  <div className="parchment-torn mt-3 inline-block px-5 py-2 shadow-lg">
                    <h2
                      className="text-4xl font-black uppercase tracking-wider text-[var(--maroon)] sm:text-5xl"
                      style={{ fontFamily: "var(--font-display)" }}
                    >
                      {GAMES.mafia.name}
                    </h2>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setLightbox({ src: "/posters/mafia.jpeg", alt: "Mafia official poster" })
                  }
                  aria-label="Enlarge Mafia poster"
                  className="group relative shrink-0 overflow-hidden rounded-md border border-[var(--amber)]/40 shadow-lg"
                >
                  <Image
                    src="/posters/mafia.jpeg"
                    alt="Mafia poster thumbnail"
                    width={84}
                    height={126}
                    className="h-28 w-20 object-cover transition-transform group-hover:scale-105"
                    priority
                  />
                  <span className="absolute bottom-1 right-1 rounded bg-black/75 p-1 text-white">
                    <Expand className="h-3 w-3" aria-hidden="true" />
                  </span>
                </button>
              </div>

              <p
                className="text-2xl text-[#EAD8B0]"
                style={{ fontFamily: "var(--font-script)" }}
              >
                &ldquo;{GAMES.mafia.tagline}&rdquo;
              </p>

              <ul className="mt-2 flex flex-col gap-2 text-sm text-[var(--parchment)]">
                <li className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-[var(--amber)]" aria-hidden="true" />
                <span>28 &amp; 29 Nov 2026</span>
                </li>
                <li className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-[var(--blood-bright)]" aria-hidden="true" />
                  <span>Venue: {GAMES.mafia.venue}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-[var(--amber)]" aria-hidden="true" />
                  <span>Max {GAMES.mafia.maxTeamSize} players per team</span>
                </li>
              </ul>
            </div>

            <div className="relative z-10 mt-8">
              <Link
                href={`/${GAMES.mafia.slug}`}
                className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-md bg-[var(--blood)] px-6 py-3 text-base font-bold uppercase tracking-wider text-white shadow-[0_0_24px_rgba(229,22,14,0.45)] transition hover:bg-[#c8120b] sm:w-auto"
              >
                <span>Book a slot</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </section>

          {/* RIGHT HALF: PRISON ESCAPE */}
          <section
            data-theme="prison"
            aria-label={GAMES.prison_escape.name}
            className="prison-landing-card prison-grain relative flex min-h-[520px] flex-col justify-between overflow-hidden bg-[var(--bg)] p-6 text-[var(--smoke)] sm:p-9 md:min-h-[640px] md:p-12"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-0 top-0 h-full w-28 opacity-15"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(90deg, #EAD8B0 0px, #EAD8B0 8px, transparent 8px, transparent 20px)",
              }}
            />
            <div aria-hidden="true" className="prison-light-floor pointer-events-none absolute inset-x-0 bottom-0 h-[48%] opacity-65" />
            <PrisonerCellArt className="pointer-events-none absolute -right-10 top-24 h-[320px] w-[340px] opacity-65 sm:right-5 sm:top-24 sm:h-[410px] sm:w-[430px] lg:right-10" />

            <div className="relative z-10 flex flex-col items-start gap-4 sm:max-w-[76%]">
              <div className="flex w-full items-start justify-between gap-4">
                <div>
                  <span className="inline-block border border-[var(--gold)]/60 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--gold)]">
                    Escape Room
                  </span>
                  <h2
                    className="mt-3 -skew-y-2 text-4xl uppercase tracking-wider text-[var(--cream)] drop-shadow-[3px_4px_0_#000] sm:text-5xl"
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    {GAMES.prison_escape.name}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setLightbox({
                      src: "/posters/prison-escape.jpeg",
                      alt: "Prison Escape official poster",
                    })
                  }
                  aria-label="Enlarge Prison Escape poster"
                  className="group relative shrink-0 overflow-hidden rounded-sm border border-[var(--gold)]/50 shadow-lg"
                >
                  <Image
                    src="/posters/prison-escape.jpeg"
                    alt="Prison Escape poster thumbnail"
                    width={84}
                    height={126}
                    className="h-28 w-20 object-cover transition-transform group-hover:scale-105"
                    priority
                  />
                  <span className="absolute bottom-1 right-1 rounded bg-black/75 p-1 text-white">
                    <Expand className="h-3 w-3" aria-hidden="true" />
                  </span>
                </button>
              </div>

              <ul className="mt-3 w-full max-w-sm divide-y divide-[var(--gold)]/30 border-y border-[var(--gold)]/50 text-sm text-[var(--cream)]">
                <li className="flex items-center gap-2 py-2">
                  <Calendar className="h-4 w-4 text-[var(--gold)]" aria-hidden="true" />
                  <span>28 &amp; 29 Nov 2026</span>
                </li>
                <li className="flex items-center gap-2 py-2">
                  <MapPin className="h-4 w-4 text-[var(--gold)]" aria-hidden="true" />
                  <span>Venue: {GAMES.prison_escape.venue}</span>
                </li>
                <li className="flex items-center gap-2 py-2">
                  <Users className="h-4 w-4 text-[var(--gold)]" aria-hidden="true" />
                  <span>Max {GAMES.prison_escape.maxTeamSize} players per team</span>
                </li>
              </ul>
            </div>

            <div className="relative z-10 mt-8">
              <Link
                href={`/${GAMES.prison_escape.slug}`}
                className="prison-sweep inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-sm border-2 border-[var(--gold)] bg-[var(--cream)] px-6 py-3 text-base font-bold uppercase tracking-wider text-[var(--night)] transition hover:bg-[var(--gold-bright)] sm:w-auto"
              >
                <span>Book a slot</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </section>
        </div>

        <section
          aria-labelledby="rang-raag-title"
          className="border-b border-white/10 bg-[radial-gradient(ellipse_at_top,rgba(201,162,75,0.10),transparent_60%)] px-5 py-12 sm:py-16"
        >
          <div className="mx-auto grid max-w-5xl items-center gap-8 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] sm:gap-12">
            <div className="mx-auto w-full max-w-sm overflow-hidden rounded-lg border border-[#D8B88A]/35 bg-[#F4E3C7] shadow-[0_20px_60px_rgba(0,0,0,0.35)]">
              <Image
                src="/posters/rang-raag-rest.jpeg"
                alt="Rang, Raag & Rest poster: 12 PM to 5 PM at A 402, Faculty Lounge"
                width={960}
                height={1280}
                sizes="(max-width: 640px) 90vw, 360px"
                className="h-auto w-full"
              />
            </div>

            <div className="mx-auto max-w-lg text-center sm:mx-0 sm:text-left">
              <p className="text-xs font-bold uppercase tracking-[0.3em] text-[#C9A24B]">
                Also happening
              </p>
              <h2
                id="rang-raag-title"
                className="mt-3 text-3xl font-black text-[#F1E4CB] sm:text-4xl"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Rang, Raag &amp; Rest
              </h2>
              <p className="mt-3 text-sm leading-6 text-[#A8A296] sm:text-base">
                Take a break and enjoy the music. See the event poster for details.
              </p>
              <dl className="mt-6 space-y-3 border-y border-[#C9A24B]/25 py-5 text-sm text-[#EAD8B0] sm:text-base">
                <div className="flex flex-col gap-1 sm:flex-row sm:gap-3">
                  <dt className="font-semibold text-[#C9A24B]">Time</dt>
                  <dd>12 PM – 5 PM</dd>
                </div>
                <div className="flex flex-col gap-1 sm:flex-row sm:gap-3">
                  <dt className="font-semibold text-[#C9A24B]">Venue</dt>
                  <dd>A 402, Faculty Lounge</dd>
                </div>
              </dl>
            </div>
          </div>
        </section>
      </main>

      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.alt}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => setLightbox(null)}
        >
          <div className="relative max-h-[90vh] max-w-md" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setLightbox(null)}
              aria-label="Close poster"
              className="absolute -right-2 -top-2 z-10 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-black/90 text-white ring-1 ring-white/30"
            >
              <X className="h-5 w-5" />
            </button>
            <Image
              src={lightbox.src}
              alt={lightbox.alt}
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
