"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../../components/AuthProvider";
import { approvePasswordResetApplication, declinePasswordResetApplication, getPasswordResetApplications, type PasswordResetApplication } from "../../lib/membership-api";

type Filter = "ALL" | PasswordResetApplication["status"];
const serial = (value: string) => `PASS-${String(value).padStart(5, "0")}`;

export default function PassResetApplicationsPage() {
  const { user, loading: authLoading } = useAuth();
  const allowed = user?.role === "ADMIN" || user?.role === "MODERATOR";
  const [filter, setFilter] = useState<Filter>("PENDING");
  const [items, setItems] = useState<PasswordResetApplication[]>([]);
  const [approvedToday, setApprovedToday] = useState(0);
  const [remainingApprovals, setRemainingApprovals] = useState<number | null>(null);
  const [busyId, setBusyId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    if (!allowed) { setLoading(false); return; }
    setLoading(true);
    try { const result = await getPasswordResetApplications(filter); setItems(result.applications); setApprovedToday(result.approved_today); setRemainingApprovals(result.remaining_approvals); setError(""); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to load requests"); }
    finally { setLoading(false); }
  }, [allowed, filter]);
  useEffect(() => { if (!authLoading) void load(); }, [authLoading, load]);

  async function act(item: PasswordResetApplication, action: "approve" | "decline") {
    if (action === "decline" && !window.confirm(`Decline ${serial(item.application_number)}?`)) return;
    setBusyId(item.id); setError(""); setNotice("");
    try {
      const result = action === "approve" ? await approvePasswordResetApplication(item.id) : await declinePasswordResetApplication(item.id);
      const nextStatus: PasswordResetApplication["status"] = action === "approve" ? "APPROVED" : "DECLINED";
      setItems((current) => current.map((application) => application.id === item.id
        ? { ...application, status: nextStatus, reviewed_at: new Date().toISOString() }
        : application));
      setNotice(result.message);
      setFilter(nextStatus);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to update request"); }
    finally { setBusyId(""); }
  }

  if (authLoading || loading) return <main className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">Loading password reset applications…</main>;
  if (!allowed) return <main className="rounded-2xl border border-rose-200 bg-rose-50 p-6"><h1 className="font-semibold text-rose-950">Access denied</h1><p className="mt-2 text-sm text-rose-800">Moderator or admin access is required.</p></main>;

  return <main className="space-y-6">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><Link href="/moderation" className="text-sm font-medium text-slate-500 hover:text-slate-900">← Moderation</Link><h1 className="mt-2 text-2xl font-semibold text-slate-950">Pass-Res Applications</h1><p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">Review reset requests. Accepted requests receive a Resend OTP that expires after 48 hours. Daily limit: 30 accepted requests.</p></div>
      <label className="text-sm font-medium text-slate-700">Show<select value={filter} onChange={(e) => setFilter(e.target.value as Filter)} className="ml-2 rounded-lg border border-slate-300 bg-white px-3 py-2"><option value="PENDING">Pending</option><option value="APPROVED">Approved</option><option value="DECLINED">Declined</option><option value="COMPLETED">Completed</option><option value="ALL">All</option></select></label></div>
    {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</div>}{notice && <div role="status" className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-900">{notice}</div>}
    <div role="status" className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-950">Password reset approvals today: <strong>{approvedToday} / 30</strong> · <strong>{remainingApprovals ?? "—"}</strong> remaining today</div>
    {items.length === 0 ? <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center"><h2 className="font-semibold text-slate-900">No requests here</h2><p className="mt-2 text-sm text-slate-500">Password reset requests will appear here.</p></div> : <section aria-label="Password reset applications" className="space-y-4">{items.map((item) => <article key={item.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-mono text-sm font-semibold text-slate-700">{serial(item.application_number)}</p><p className="mt-1 break-all text-base font-semibold text-slate-950">{item.email}</p></div><span className={`rounded-full px-3 py-1 text-xs font-semibold ${item.status === "PENDING" ? "bg-amber-50 text-amber-900" : item.status === "APPROVED" ? "bg-teal-50 text-teal-900" : "bg-slate-100 text-slate-700"}`}>{item.status}</span></div><p className="mt-4 text-sm text-slate-600">Requested {new Date(item.created_at).toLocaleString()} · Active account {item.account_exists ? "found" : "not found"}</p>
      {item.status === "PENDING" && <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-4"><button disabled={busyId === item.id || !item.account_exists} onClick={() => void act(item, "approve")} className="rounded-lg bg-teal-900 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busyId === item.id ? "Working…" : "Accept and email OTP"}</button><button disabled={busyId === item.id} onClick={() => void act(item, "decline")} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 disabled:opacity-50">Decline</button></div>}
      {item.status === "APPROVED" && <div className="mt-4 rounded-xl bg-teal-50 p-4 text-sm text-teal-950"><p>The OTP was emailed to the user and expires {item.code_expires_at ? new Date(item.code_expires_at).toLocaleString() : "after 48 hours"}.</p></div>}</article>)}</section>}
  </main>;
}
