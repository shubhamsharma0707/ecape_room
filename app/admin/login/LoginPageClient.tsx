"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Lock } from "lucide-react";

export default function LoginPageClient() {
  const router = useRouter();
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      const json = await res.json();
      if (res.ok && json.ok) {
        router.replace("/admin");
        return;
      }
      setError(json?.error?.message ?? "Incorrect passcode.");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#0D0507] px-4">
      <div className="w-full max-w-sm rounded-xl border border-[#7A0F10]/60 bg-[#150809] p-8 shadow-2xl">
        <div className="mb-6 flex flex-col items-center gap-2">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#E5160E]/20 ring-1 ring-[#E5160E]/50">
            <Lock className="h-6 w-6 text-[#FF4A3D]" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-bold text-[#E9D3A4]">Admin Access</h1>
          <p className="text-center text-xs text-[#B9B1A6]">
            Damru × Sannidhyam — Escape Games
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && (
            <div
              role="alert"
              className="rounded-md border border-[#FF5A4D]/50 bg-[#FF5A4D]/15 px-3 py-2.5 text-sm text-[#FFD2CE]"
            >
              {error}
            </div>
          )}
          <div>
            <label
              htmlFor="passcode"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#B9B1A6]"
            >
              Passcode
            </label>
            <input
              id="passcode"
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              autoComplete="current-password"
              required
              placeholder="Enter admin passcode"
              className="w-full min-h-[44px] rounded-md border border-[#7A0F10]/70 bg-[#0A0506] px-3 py-2 text-sm text-white placeholder:text-[#5A5250]"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-md bg-[#E5160E] px-4 py-3 text-sm font-bold uppercase tracking-wider text-white transition hover:bg-[#c8120b] disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>{submitting ? "Authenticating…" : "Sign in"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
