"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Download,
  Loader2,
  LogOut,
  RefreshCw,
  Shield,
  Trash2,
  UserMinus,
  Users,
} from "lucide-react";
import { EVENT_DATES, type EventDate, type GameKey } from "@/lib/config";
import { getSlotDefinition, formatEventDateShort } from "@/lib/time";

type SlotStatus = "closed" | "available" | "open" | "booked" | "full";

interface AdminMember {
  id: string;
  position: number;
  role: "leader" | "member" | "solo";
  name: string;
  phone: string | null;
}

interface AdminTeam {
  id: string;
  teamName: string;
  teamType: "preformed" | "solo_pool";
  openToJoiners: boolean;
  bookingCode: string;
  createdAt: string;
  members: AdminMember[];
}

interface AdminRow {
  game: GameKey;
  gameName: string;
  venue: string;
  date: EventDate;
  slotIndex: number;
  slotLabel: string;
  status: SlotStatus;
  blocked: boolean;
  blockReason: string | null;
  max: number;
  team: AdminTeam | null;
}

interface AdminSummary {
  totalTeams: number;
  totalPlayers: number;
  openTeams: number;
}

const STATUS_BADGE: Record<SlotStatus, { text: string; cls: string }> = {
  available: { text: "Available", cls: "bg-emerald-900/50 text-emerald-300 border-emerald-700" },
  open: { text: "Open", cls: "bg-amber-900/50 text-amber-300 border-amber-700" },
  booked: { text: "Booked", cls: "bg-blue-900/50 text-blue-300 border-blue-700" },
  full: { text: "Full", cls: "bg-purple-900/50 text-purple-300 border-purple-700" },
  closed: { text: "Closed", cls: "bg-neutral-800 text-neutral-500 border-neutral-700" },
};

const GAME_OPTIONS: { key: GameKey; label: string }[] = [
  { key: "mafia", label: "Mafia" },
  { key: "prison_escape", label: "Prison Escape" },
];

function ConfirmDialog({
  message,
  onConfirm,
  onCancel,
}: {
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-sm rounded-xl border border-white/20 bg-[#1A1A1A] p-6 shadow-2xl">
        <div className="mb-4 flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" aria-hidden="true" />
          <p className="text-sm text-white">{message}</p>
        </div>
        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 min-h-[44px] rounded-md bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700"
          >
            Confirm
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 min-h-[44px] rounded-md border border-white/20 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: SlotStatus }) {
  const badge = STATUS_BADGE[status];
  return (
    <span className={`inline-flex rounded border px-2 py-0.5 text-xs font-bold uppercase tracking-wide ${badge.cls}`}>
      {badge.text}
    </span>
  );
}

export default function AdminDashboardClient() {
  const router = useRouter();
  const [rows, setRows] = useState<AdminRow[]>([]);
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [gameFilter, setGameFilter] = useState<GameKey | "">("");
  const [dateFilter, setDateFilter] = useState<EventDate | "">("");
  const [confirmDialog, setConfirmDialog] = useState<{ message: string; onConfirm: () => void } | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{ msg: string; ok: boolean } | null>(null);
  const [blockReasonInput, setBlockReasonInput] = useState("");

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (gameFilter) params.set("game", gameFilter);
      if (dateFilter) params.set("date", dateFilter);
      const res = await fetch(`/api/admin/bookings?${params}`);
      if (res.status === 401) {
        router.replace("/admin/login");
        return;
      }
      const json = await res.json();
      if (!json.ok) throw new Error(json?.error?.message ?? "Failed");
      setRows(json.rows);
      setSummary(json.summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load bookings.");
    } finally {
      setLoading(false);
    }
  }, [gameFilter, dateFilter, router]);

  useEffect(() => {
    const timer = window.setTimeout(() => void fetchData(), 0);
    return () => window.clearTimeout(timer);
  }, [fetchData]);

  function showFeedback(msg: string, ok: boolean) {
    setActionFeedback({ msg, ok });
    setTimeout(() => setActionFeedback(null), 3500);
  }

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.replace("/admin/login");
  }

  async function deleteTeam(teamId: string, teamName: string) {
    setConfirmDialog({
      message: `Delete team "${teamName}" and all its members? This frees the slot.`,
      onConfirm: async () => {
        setConfirmDialog(null);
        try {
          const res = await fetch(`/api/admin/teams/${teamId}`, { method: "DELETE" });
          const json = await res.json();
          if (!res.ok) throw new Error(json?.error?.message ?? "Failed");
          showFeedback("Team deleted successfully.", true);
          void fetchData();
        } catch (err) {
          showFeedback(err instanceof Error ? err.message : "Could not delete team.", false);
        }
      },
    });
  }

  async function removeMember(memberId: string, memberName: string) {
    setConfirmDialog({
      message: `Remove solo joiner "${memberName}" from the team?`,
      onConfirm: async () => {
        setConfirmDialog(null);
        try {
          const res = await fetch(`/api/admin/members/${memberId}`, { method: "DELETE" });
          const json = await res.json();
          if (!res.ok) throw new Error(json?.error?.message ?? "Failed");
          showFeedback(`Member removed${json.teamDeleted ? " (team deleted — slot now available)" : ""}.`, true);
          void fetchData();
        } catch (err) {
          showFeedback(err instanceof Error ? err.message : "Could not remove member.", false);
        }
      },
    });
  }

  async function blockSlot(game: GameKey, date: EventDate, slotIndex: number) {
    try {
      const res = await fetch("/api/admin/blocks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ game, date, slotIndex, reason: blockReasonInput.trim() || undefined }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message ?? "Failed");
      showFeedback("Slot blocked.", true);
      setBlockReasonInput("");
      void fetchData();
    } catch (err) {
      showFeedback(err instanceof Error ? err.message : "Could not block slot.", false);
    }
  }

  async function unblockSlot(game: GameKey, date: EventDate, slotIndex: number) {
    try {
      const res = await fetch("/api/admin/blocks", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ game, date, slotIndex }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message ?? "Failed");
      showFeedback("Slot unblocked.", true);
      void fetchData();
    } catch (err) {
      showFeedback(err instanceof Error ? err.message : "Could not unblock slot.", false);
    }
  }

  function exportCSV() {
    const params = new URLSearchParams();
    if (gameFilter) params.set("game", gameFilter);
    if (dateFilter) params.set("date", dateFilter);
    window.open(`/api/admin/export?${params}`, "_blank");
  }

  return (
    <div className="min-h-screen bg-[#0D0D0D] text-white">
      {confirmDialog && (
        <ConfirmDialog
          message={confirmDialog.message}
          onConfirm={confirmDialog.onConfirm}
          onCancel={() => setConfirmDialog(null)}
        />
      )}

      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#121212]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Shield className="h-5 w-5 text-[#E5160E]" aria-hidden="true" />
            <div>
              <p className="text-sm font-bold text-white leading-none">Admin Dashboard</p>
              <p className="text-[11px] text-[#A09898]">Damru × Sannidhyam — Escape Games</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={exportCSV}
              className="flex min-h-[38px] items-center gap-1.5 rounded-md border border-white/20 px-3 py-1.5 text-xs font-semibold hover:bg-white/10"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() => void fetchData()}
              className="flex min-h-[38px] items-center gap-1.5 rounded-md border border-white/20 px-3 py-1.5 text-xs font-semibold hover:bg-white/10"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="flex min-h-[38px] items-center gap-1.5 rounded-md border border-red-700/50 px-3 py-1.5 text-xs font-semibold text-red-400 hover:bg-red-900/30"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-5">
        {/* Action feedback toast */}
        {actionFeedback && (
          <div
            role="status"
            className={`mb-4 flex items-center gap-2 rounded-md border px-3 py-2.5 text-sm ${
              actionFeedback.ok
                ? "border-emerald-700/50 bg-emerald-900/30 text-emerald-300"
                : "border-red-700/50 bg-red-900/30 text-red-300"
            }`}
          >
            {actionFeedback.ok ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{actionFeedback.msg}</span>
          </div>
        )}

        {/* Summary chips */}
        {summary && (
          <div className="mb-5 grid grid-cols-3 gap-3">
            {[
              { label: "Total Teams", value: summary.totalTeams, icon: Users, color: "text-blue-400" },
              { label: "Total Players", value: summary.totalPlayers, icon: Users, color: "text-purple-400" },
              {
                label: "Open Teams",
                value: summary.openTeams,
                icon: AlertTriangle,
                color: "text-amber-400",
                highlight: summary.openTeams > 0,
              },
            ].map((chip) => (
              <div
                key={chip.label}
                className={`rounded-lg border px-4 py-3 ${
                  chip.highlight ? "border-amber-700/50 bg-amber-900/20" : "border-white/10 bg-[#1A1A1A]"
                }`}
              >
                <p className="text-xs text-[#A09898]">{chip.label}</p>
                <p className={`mt-1 text-2xl font-bold ${chip.color}`}>{chip.value}</p>
              </div>
            ))}
          </div>
        )}

        {/* Filters */}
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <select
            value={gameFilter}
            onChange={(e) => setGameFilter(e.target.value as GameKey | "")}
            className="min-h-[40px] rounded-md border border-white/20 bg-[#1A1A1A] px-3 py-1.5 text-sm text-white"
            aria-label="Filter by game"
          >
            <option value="">All games</option>
            {GAME_OPTIONS.map((g) => (
              <option key={g.key} value={g.key}>
                {g.label}
              </option>
            ))}
          </select>
          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value as EventDate | "")}
            className="min-h-[40px] rounded-md border border-white/20 bg-[#1A1A1A] px-3 py-1.5 text-sm text-white"
            aria-label="Filter by date"
          >
            <option value="">All dates</option>
            {EVENT_DATES.map((d) => (
              <option key={d} value={d}>
                {formatEventDateShort(d)}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2 rounded-md border border-white/20 bg-[#1A1A1A] px-3 py-1.5">
            <input
              type="text"
              value={blockReasonInput}
              onChange={(e) => setBlockReasonInput(e.target.value)}
              placeholder="Block reason (optional)"
              maxLength={120}
              className="bg-transparent text-sm text-white placeholder:text-[#666] outline-none w-44"
            />
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-md border border-red-700/50 bg-red-900/30 px-3 py-2.5 text-sm text-red-300"
          >
            {error}
            <button
              type="button"
              onClick={() => void fetchData()}
              className="ml-3 underline text-red-200 hover:text-white"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-[#E5160E]" aria-hidden="true" />
            <span className="ml-3 text-[#A09898]">Loading bookings…</span>
          </div>
        ) : (
          <div className="space-y-4">
            {rows.map((row) => {
              const slotDef = getSlotDefinition(row.game, row.date, row.slotIndex);
              const isOpen = row.status === "open";

              return (
                <div
                  key={`${row.game}:${row.date}:${row.slotIndex}`}
                  className={`rounded-lg border p-4 ${
                    isOpen
                      ? "border-amber-700/60 bg-amber-950/25"
                      : row.blocked
                        ? "border-white/10 bg-[#161616] opacity-70"
                        : "border-white/10 bg-[#1A1A1A]"
                  }`}
                >
                  {/* Row header */}
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-widest text-[#A09898]">
                        {row.gameName} · {row.venue}
                      </span>
                      <span className="text-xs text-[#666]">|</span>
                      <span className="text-sm font-semibold text-white">
                        {formatEventDateShort(row.date)} · {slotDef.label}
                      </span>
                      <StatusBadge status={row.status} />
                      {isOpen && (
                        <span className="animate-pulse rounded bg-amber-600 px-1.5 py-0.5 text-[10px] font-bold uppercase text-black">
                          Needs players
                        </span>
                      )}
                    </div>

                    {/* Block / unblock */}
                    <div>
                      {row.blocked ? (
                        <button
                          type="button"
                          onClick={() => void unblockSlot(row.game, row.date, row.slotIndex)}
                          className="flex min-h-[36px] items-center gap-1.5 rounded border border-emerald-700/50 px-3 py-1 text-xs font-semibold text-emerald-400 hover:bg-emerald-900/30"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Unblock
                        </button>
                      ) : !row.team ? (
                        <button
                          type="button"
                          onClick={() => void blockSlot(row.game, row.date, row.slotIndex)}
                          className="flex min-h-[36px] items-center gap-1.5 rounded border border-red-700/50 px-3 py-1 text-xs font-semibold text-red-400 hover:bg-red-900/30"
                        >
                          <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                          Block slot
                        </button>
                      ) : null}
                    </div>
                  </div>

                  {row.blocked && (
                    <p className="mt-1.5 text-xs text-[#888]">
                      Blocked{row.blockReason ? `: ${row.blockReason}` : " (no reason given)"}
                    </p>
                  )}

                  {/* Team & members */}
                  {row.team ? (
                    <div className="mt-3">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#A09898]">
                        <span className="font-bold text-white">{row.team.teamName}</span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                            row.team.teamType === "preformed"
                              ? "bg-blue-900/50 text-blue-300"
                              : "bg-purple-900/50 text-purple-300"
                          }`}
                        >
                          {row.team.teamType === "preformed" ? "Pre-formed" : "Solo pool"}
                        </span>
                        <span className="font-mono text-amber-400">{row.team.bookingCode}</span>
                        <span>
                          {row.team.members.length}/{row.max} players
                        </span>
                        {row.team.openToJoiners && (
                          <span className="text-emerald-400">· Open to joiners</span>
                        )}
                      </div>

                      <div className="mt-2.5 overflow-x-auto rounded border border-white/10">
                        <table className="w-full min-w-[500px] text-xs">
                          <thead className="bg-[#242424]">
                            <tr>
                              <th className="px-3 py-2 text-left font-semibold text-[#A09898]">#</th>
                              <th className="px-3 py-2 text-left font-semibold text-[#A09898]">Role</th>
                              <th className="px-3 py-2 text-left font-semibold text-[#A09898]">Name</th>
                              <th className="px-3 py-2 text-left font-semibold text-[#A09898]">Phone</th>
                              <th className="px-3 py-2 text-left font-semibold text-[#A09898]">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/5">
                            {row.team.members.map((m) => (
                              <tr key={m.id} className="hover:bg-white/[0.03]">
                                <td className="px-3 py-2 text-[#888]">{m.position}</td>
                                <td className="px-3 py-2">
                                  <span
                                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                                      m.role === "leader"
                                        ? "bg-blue-900/60 text-blue-300"
                                        : m.role === "solo"
                                          ? "bg-purple-900/60 text-purple-300"
                                          : "bg-neutral-800 text-neutral-400"
                                    }`}
                                  >
                                    {m.role}
                                  </span>
                                </td>
                                <td className="px-3 py-2 font-medium text-white">{m.name}</td>
                                <td className="px-3 py-2 font-mono text-[#A09898]">
                                  {m.phone ?? <span className="text-[#555]">—</span>}
                                </td>
                                <td className="px-3 py-2">
                                  {m.role === "solo" ? (
                                    <button
                                      type="button"
                                      onClick={() => void removeMember(m.id, m.name)}
                                      aria-label={`Remove ${m.name}`}
                                      className="flex min-h-[32px] items-center gap-1 rounded border border-red-700/40 px-2 py-1 text-[10px] font-semibold text-red-400 hover:bg-red-900/30"
                                    >
                                      <UserMinus className="h-3 w-3" aria-hidden="true" />
                                      Remove
                                    </button>
                                  ) : (
                                    <span className="text-[#444] text-[10px]">—</span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      <div className="mt-2.5 flex justify-end">
                        <button
                          type="button"
                          onClick={() => void deleteTeam(row.team!.id, row.team!.teamName)}
                          className="flex min-h-[36px] items-center gap-1.5 rounded border border-red-700/50 px-3 py-1 text-xs font-semibold text-red-400 hover:bg-red-900/30"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Delete team &amp; free slot
                        </button>
                      </div>
                    </div>
                  ) : !row.blocked ? (
                    <p className="mt-2 text-xs text-[#555]">Empty slot — no bookings yet.</p>
                  ) : null}
                </div>
              );
            })}

            {rows.length === 0 && !loading && (
              <div className="rounded-lg border border-white/10 bg-[#1A1A1A] p-10 text-center text-sm text-[#A09898]">
                No slots found for the selected filters.
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
