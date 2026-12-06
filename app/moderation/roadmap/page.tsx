"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import ProfilePageLayout from "../../components/ProfilePageLayout";
import { useAuth } from "../../components/AuthProvider";
import { createRoadmapItem, getRoadmapItems, updateRoadmapItem, type RoadmapItem, type RoadmapPriority, type RoadmapStatus } from "../../lib/roadmap-api";

const COLUMNS: { status: RoadmapStatus; title: string; hint: string }[] = [
  { status: "PLANNED", title: "Planned", hint: "Ideas accepted for future work" },
  { status: "IN_PROGRESS", title: "In progress", hint: "Work that is currently underway" },
  { status: "DONE", title: "Done", hint: "Completed roadmap items" },
  { status: "PAUSED", title: "Paused", hint: "Deferred for now" },
];
const priorityStyle: Record<RoadmapPriority, string> = {
  HIGH: "bg-rose-50 text-rose-800",
  MEDIUM: "bg-amber-50 text-amber-800",
  LOW: "bg-emerald-50 text-emerald-800",
};

export default function AdminRoadmapPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState<RoadmapItem[]>([]);
  const [loadingItems, setLoadingItems] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<RoadmapPriority>("MEDIUM");

  const allowed = user?.role === "MODERATOR" || user?.role === "ADMIN";
  useEffect(() => {
    if (!loading && !allowed) router.replace(user ? "/me" : "/login?next=%2Fmoderation%2Froadmap");
  }, [allowed, loading, router, user]);

  async function loadItems() {
    setError("");
    setLoadingItems(true);
    try { setItems(await getRoadmapItems()); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not load the roadmap."); }
    finally { setLoadingItems(false); }
  }
  useEffect(() => { if (allowed) void loadItems(); }, [allowed]);

  const grouped = useMemo(() => Object.fromEntries(COLUMNS.map(({ status }) => [status, items.filter((item) => item.status === status)])) as Record<RoadmapStatus, RoadmapItem[]>, [items]);

  async function onCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      const item = await createRoadmapItem({ title, description, priority });
      setItems((current) => [item, ...current]);
      setTitle(""); setDescription(""); setPriority("MEDIUM");
    } catch (err) { setError(err instanceof Error ? err.message : "Could not add this roadmap item."); }
    finally { setSaving(false); }
  }

  async function onStatusChange(item: RoadmapItem, status: RoadmapStatus) {
    setError("");
    try {
      const updated = await updateRoadmapItem(item.id, { status });
      setItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, ...updated } : entry));
    } catch (err) { setError(err instanceof Error ? err.message : "Could not update the roadmap item."); }
  }

  if (loading || !allowed) return <ProfilePageLayout><div className="mx-auto max-w-5xl py-16 text-center text-sm text-slate-500">Checking moderator access…</div></ProfilePageLayout>;

  return <ProfilePageLayout>
    <div className="mx-auto max-w-7xl py-5 sm:py-8">
      <header className="mb-7">
        <p className="text-sm font-semibold text-teal-800">Moderator and admin workspace</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-950">Product roadmap</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">Record upcoming Shabdhan improvements, keep their context, and move them through planned, in progress, done, or paused.</p>
      </header>
      <form onSubmit={onCreate} className="mb-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-semibold text-slate-950">Add a plan</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-[1fr_12rem]">
          <label className="text-sm font-medium text-slate-700">Title<input required maxLength={180} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="For example, Dhaka city safety guide" className="mt-1.5 block w-full rounded-xl border border-slate-200 px-3 py-2.5" /></label>
          <label className="text-sm font-medium text-slate-700">Priority<select value={priority} onChange={(event) => setPriority(event.target.value as RoadmapPriority)} className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5"><option value="HIGH">High</option><option value="MEDIUM">Medium</option><option value="LOW">Low</option></select></label>
        </div>
        <label className="mt-4 block text-sm font-medium text-slate-700">Notes<textarea maxLength={5000} rows={3} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="What should this do, and what needs to happen next?" className="mt-1.5 block w-full resize-y rounded-xl border border-slate-200 px-3 py-2.5" /></label>
        <button disabled={saving || !title.trim()} className="mt-4 rounded-xl bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-900 disabled:cursor-not-allowed disabled:opacity-60">{saving ? "Adding…" : "Add to roadmap"}</button>
      </form>
      {error && <div role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error} <button type="button" onClick={() => void loadItems()} className="ml-2 font-semibold underline">Retry</button></div>}
      {loadingItems ? <p className="py-8 text-center text-sm text-slate-500">Loading roadmap…</p> : <div className="grid gap-4 xl:grid-cols-4 md:grid-cols-2">
        {COLUMNS.map((column) => <section key={column.status} aria-label={`${column.title} roadmap items`} className="min-h-64 rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center justify-between gap-2"><h2 className="font-semibold text-slate-950">{column.title}</h2><span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold tabular-nums text-slate-600">{grouped[column.status].length}</span></div>
          <p className="mt-1 text-xs text-slate-500">{column.hint}</p>
          <div className="mt-4 space-y-3">{grouped[column.status].map((item) => <article key={item.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-2"><h3 className="font-semibold leading-5 text-slate-900">{item.title}</h3><span className={`shrink-0 rounded-full px-2 py-1 text-[11px] font-semibold ${priorityStyle[item.priority]}`}>{item.priority.toLowerCase()}</span></div>
            {item.description && <p className="mt-2 whitespace-pre-wrap text-sm leading-5 text-slate-600">{item.description}</p>}
            <label className="mt-4 block text-xs font-medium text-slate-500">Move to<select aria-label={`Update status for ${item.title}`} value={item.status} onChange={(event) => void onStatusChange(item, event.target.value as RoadmapStatus)} className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-800">{COLUMNS.map((option) => <option key={option.status} value={option.status}>{option.title}</option>)}</select></label>
            <p className="mt-2 text-[11px] text-slate-400">Updated {new Date(item.updated_at).toLocaleDateString()}</p>
          </article>)}{grouped[column.status].length === 0 && <p className="rounded-xl border border-dashed border-slate-300 bg-white/70 px-3 py-5 text-center text-sm text-slate-500">No plans here yet.</p>}</div>
        </section>)}
      </div>}
    </div>
  </ProfilePageLayout>;
}
