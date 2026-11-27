"use client";

import { useRef, useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import type { PublicBookingConfirmation } from "@/lib/booking-response";
import { GAMES, RULES, type EventDate, type GameKey } from "@/lib/config";
import { createTeamSchema, zodIssuesToFields } from "@/lib/validation";

export function TeamForm({
  game,
  date,
  slotIndex,
  theme,
  onSuccess,
  onSlotStateChanged,
}: {
  game: GameKey;
  date: EventDate;
  slotIndex: number;
  theme: "mafia" | "prison";
  onSuccess: (booking: PublicBookingConfirmation, alreadyBooked: boolean) => void;
  onSlotStateChanged: () => void;
}) {
  const cfg = GAMES[game];
  const minOthers = cfg.minPreformedTeamSize - 1;
  const maxOthers = cfg.maxTeamSize - 1;

  const [teamName, setTeamName] = useState("");
  const [leaderName, setLeaderName] = useState("");
  const [leaderPhone, setLeaderPhone] = useState("");
  const [memberNames, setMemberNames] = useState<string[]>(() => Array(minOthers).fill(""));
  const [openToJoiners, setOpenToJoiners] = useState(false);
  const [website, setWebsite] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const formRef = useRef<HTMLFormElement>(null);

  const totalSize = 1 + memberNames.length;
  const isFull = totalSize >= cfg.maxTeamSize;

  function focusFirstInvalid(errors: Record<string, string>) {
    const firstKey = Object.keys(errors)[0];
    if (!firstKey || !formRef.current) return;
    const selector = `[data-field="${firstKey}"]`;
    const el = formRef.current.querySelector<HTMLElement>(selector);
    el?.focus();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;

    setFormError(null);
    const payload = {
      game,
      date,
      slotIndex,
      teamName,
      leaderName,
      leaderPhone,
      memberNames,
      openToJoiners: isFull ? false : openToJoiners,
      website,
    };

    const parsed = createTeamSchema.safeParse(payload);
    if (!parsed.success) {
      const errs = zodIssuesToFields(parsed.error.issues);
      setFieldErrors(errs);
      requestAnimationFrame(() => focusFirstInvalid(errs));
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const res = await fetch("/api/bookings/team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();

      if (res.ok && json.ok) {
        onSuccess(json.booking, Boolean(json.alreadyBooked));
        return;
      }

      if (json?.error?.fields) {
        setFieldErrors(json.error.fields);
        requestAnimationFrame(() => focusFirstInvalid(json.error.fields));
      }

      setFormError(json?.error?.message ?? "Could not complete booking. Please try again.");

      if (res.status === 409) {
        onSlotStateChanged();
      }
    } catch {
      setFormError("Network error. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const inputCls =
    theme === "mafia"
      ? "w-full min-h-[44px] rounded-md border border-[#7A0F10]/70 bg-[#0D0607] px-3 py-2 text-sm text-white placeholder:text-[#8E857D]"
      : "w-full min-h-[44px] rounded-sm border border-[#C9A24B]/45 bg-[#0F0F0F] px-3 py-2 text-sm text-white placeholder:text-[#8A8479]";

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="flex flex-col gap-3.5">
      {/* Honeypot */}
      <input
        type="text"
        name="website"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="absolute -left-[9999px] h-0 w-0 opacity-0"
      />

      {formError && (
        <div
          role="alert"
          className="rounded-md border border-[var(--danger)]/60 bg-[var(--danger)]/15 px-3 py-2.5 text-sm text-[#FFD2CE]"
        >
          {formError}
        </div>
      )}

      <div>
        <label htmlFor="team-name" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[var(--smoke)]">
          Team name
        </label>
        <input
          id="team-name"
          data-field="teamName"
          type="text"
          value={teamName}
          onChange={(e) => setTeamName(e.target.value)}
          placeholder="e.g. Night Owls"
          maxLength={40}
          required
          className={inputCls}
        />
        {fieldErrors.teamName && (
          <p className="mt-1 text-xs text-[var(--danger)]">{fieldErrors.teamName}</p>
        )}
      </div>

      <div>
        <label htmlFor="leader-name" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[var(--smoke)]">
          Leader name
        </label>
        <input
          id="leader-name"
          data-field="leaderName"
          type="text"
          autoComplete="name"
          value={leaderName}
          onChange={(e) => setLeaderName(e.target.value)}
          placeholder="Your full name"
          maxLength={50}
          required
          className={inputCls}
        />
        {fieldErrors.leaderName && (
          <p className="mt-1 text-xs text-[var(--danger)]">{fieldErrors.leaderName}</p>
        )}
      </div>

      <div>
        <label htmlFor="leader-phone" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[var(--smoke)]">
          Leader phone number
        </label>
        <input
          id="leader-phone"
          data-field="leaderPhone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={leaderPhone}
          onChange={(e) => setLeaderPhone(e.target.value)}
          placeholder="10-digit mobile number"
          required
          className={inputCls}
        />
        {fieldErrors.leaderPhone && (
          <p className="mt-1 text-xs text-[var(--danger)]">{fieldErrors.leaderPhone}</p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-[var(--smoke)]">
            Other team members (names only)
          </span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
              theme === "mafia"
                ? "bg-[var(--parchment)]/15 text-[var(--parchment)]"
                : "bg-[var(--gold)]/15 text-[var(--cream)]"
            }`}
          >
            Team size: {totalSize} / {cfg.maxTeamSize}
          </span>
        </div>

        {memberNames.map((member, idx) => {
          const errKey = `memberNames.${idx}`;
          return (
            <div key={idx} className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <input
                  data-field={errKey}
                  type="text"
                  aria-label={`Member ${idx + 2} name`}
                  value={member}
                  onChange={(e) => {
                    const next = [...memberNames];
                    next[idx] = e.target.value;
                    setMemberNames(next);
                  }}
                  placeholder={`Member ${idx + 2} name`}
                  maxLength={50}
                  required
                  className={inputCls}
                />
                {memberNames.length > minOthers && (
                  <button
                    type="button"
                    aria-label={`Remove member ${idx + 2}`}
                    onClick={() => {
                      setMemberNames((prev) => prev.filter((_, i) => i !== idx));
                    }}
                    className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-md border border-white/15 text-[var(--smoke)] hover:border-[var(--danger)] hover:text-[var(--danger)]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
              {fieldErrors[errKey] && (
                <p className="text-xs text-[var(--danger)]">{fieldErrors[errKey]}</p>
              )}
            </div>
          );
        })}

        {fieldErrors.memberNames && (
          <p className="text-xs text-[var(--danger)]">{fieldErrors.memberNames}</p>
        )}

        {memberNames.length < maxOthers && (
          <button
            type="button"
            onClick={() => setMemberNames((prev) => [...prev, ""])}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-md border border-dashed border-white/25 px-3 py-2 text-xs font-semibold text-white hover:border-white/50 hover:bg-white/5"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add member</span>
          </button>
        )}
      </div>

      {RULES.allowPartialTeamsToOpenSeats && !isFull && (
        <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-md border border-white/15 bg-black/25 px-3 py-2 text-xs text-white sm:text-sm">
          <input
            type="checkbox"
            checked={openToJoiners}
            onChange={(e) => setOpenToJoiners(e.target.checked)}
            className="h-4 w-4 accent-[var(--blood)]"
          />
          <span>Let other players join our empty seats</span>
        </label>
      )}

      <button
        type="submit"
        disabled={submitting}
        className={`mt-1 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-md px-4 py-3 text-sm font-bold uppercase tracking-wider transition disabled:opacity-60 ${
          theme === "mafia"
            ? "bg-[var(--blood)] text-white hover:bg-[#c8120b]"
            : "bg-[var(--cream)] text-[var(--night)] hover:bg-[var(--gold-bright)]"
        }`}
      >
        {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        <span>{submitting ? "Confirming..." : "Confirm booking"}</span>
      </button>
    </form>
  );
}
