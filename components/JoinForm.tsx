"use client";

import { useRef, useState } from "react";
import { Loader2, Users } from "lucide-react";
import type { PublicBookingConfirmation } from "@/lib/booking-response";
import type { EventDate, GameKey } from "@/lib/config";
import { joinTeamSchema, zodIssuesToFields } from "@/lib/validation";

export function JoinForm({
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
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [website, setWebsite] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const formRef = useRef<HTMLFormElement>(null);

  function focusFirstInvalid(errors: Record<string, string>) {
    const firstKey = Object.keys(errors)[0];
    if (!firstKey || !formRef.current) return;
    const el = formRef.current.querySelector<HTMLElement>(`[data-field="${firstKey}"]`);
    el?.focus();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;

    setFormError(null);
    const payload = { game, date, slotIndex, name, phone, website };

    const parsed = joinTeamSchema.safeParse(payload);
    if (!parsed.success) {
      const errs = zodIssuesToFields(parsed.error.issues);
      setFieldErrors(errs);
      requestAnimationFrame(() => focusFirstInvalid(errs));
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const res = await fetch("/api/bookings/join", {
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

      setFormError(json?.error?.message ?? "Could not join team. Please try again.");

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
        <label htmlFor="solo-name" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[var(--smoke)]">
          Your name
        </label>
        <input
          id="solo-name"
          data-field="name"
          type="text"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your full name"
          maxLength={50}
          required
          className={inputCls}
        />
        {fieldErrors.name && (
          <p className="mt-1 text-xs text-[var(--danger)]">{fieldErrors.name}</p>
        )}
      </div>

      <div>
        <label htmlFor="solo-phone" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-[var(--smoke)]">
          Your phone number
        </label>
        <input
          id="solo-phone"
          data-field="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="10-digit mobile number"
          required
          className={inputCls}
        />
        {fieldErrors.phone && (
          <p className="mt-1 text-xs text-[var(--danger)]">{fieldErrors.phone}</p>
        )}
      </div>

      <div className="flex items-start gap-2 rounded-md border border-white/15 bg-black/25 px-3 py-2.5 text-xs text-[var(--smoke)]">
        <Users className="mt-0.5 h-4 w-4 shrink-0 text-white/75" aria-hidden="true" />
        <span>You&apos;ll be placed in this slot&apos;s team. Teammates are matched automatically.</span>
      </div>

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
        <span>{submitting ? "Joining..." : "Join team"}</span>
      </button>
    </form>
  );
}
