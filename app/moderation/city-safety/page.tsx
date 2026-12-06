"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import ProfilePageLayout from "../../components/ProfilePageLayout";
import { useAuth } from "../../components/AuthProvider";
import { bangladeshCityCorporations } from "../../../shared/report-location";
import { getCategories, getPublicReportStatistics, type Category, type PublicReportStatistic } from "../../lib/reports-api";

type MajorCity = { name: string; division: string; district: string; corporations: string[] };
const MAJOR_CITIES: MajorCity[] = [
  { name: "Dhaka", division: "Dhaka", district: "Dhaka", corporations: bangladeshCityCorporations("Dhaka", "Dhaka") },
  { name: "Chattogram", division: "Chattogram", district: "Chattogram", corporations: bangladeshCityCorporations("Chattogram", "Chattogram") },
  { name: "Gazipur", division: "Dhaka", district: "Gazipur", corporations: bangladeshCityCorporations("Dhaka", "Gazipur") },
  { name: "Narayanganj", division: "Dhaka", district: "Narayanganj", corporations: bangladeshCityCorporations("Dhaka", "Narayanganj") },
  { name: "Cumilla", division: "Chattogram", district: "Cumilla", corporations: bangladeshCityCorporations("Chattogram", "Cumilla") },
  { name: "Khulna", division: "Khulna", district: "Khulna", corporations: bangladeshCityCorporations("Khulna", "Khulna") },
  { name: "Rajshahi", division: "Rajshahi", district: "Rajshahi", corporations: bangladeshCityCorporations("Rajshahi", "Rajshahi") },
  { name: "Rangpur", division: "Rangpur", district: "Rangpur", corporations: bangladeshCityCorporations("Rangpur", "Rangpur") },
  { name: "Sylhet", division: "Sylhet", district: "Sylhet", corporations: bangladeshCityCorporations("Sylhet", "Sylhet") },
  { name: "Barishal", division: "Barishal", district: "Barishal", corporations: bangladeshCityCorporations("Barishal", "Barishal") },
  { name: "Mymensingh", division: "Mymensingh", district: "Mymensingh", corporations: bangladeshCityCorporations("Mymensingh", "Mymensingh") },
];

export default function CitySafetyPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const allowed = user?.role === "MODERATOR" || user?.role === "ADMIN";
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState("");
  const [cityCounts, setCityCounts] = useState<Record<string, number>>({});
  const [selectedCity, setSelectedCity] = useState("Dhaka");
  const [categoryBreakdown, setCategoryBreakdown] = useState<PublicReportStatistic[]>([]);
  const [busy, setBusy] = useState(true);
  const [breakdownBusy, setBreakdownBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!loading && !allowed) router.replace(user ? "/me" : "/login?next=%2Fmoderation%2Fcity-safety");
  }, [allowed, loading, router, user]);

  useEffect(() => {
    if (!allowed) return;
    let active = true;
    getCategories().then((result) => { if (active) setCategories(result.categories); }).catch(() => { if (active) setCategories([]); });
    setBusy(true); setError("");
    Promise.all(MAJOR_CITIES.map(async (city) => {
      const rows = await getPublicReportStatistics({ groupBy: "district", sortBy: "count", direction: "desc", categoryId, division: city.division, district: city.district });
      return [city.name, rows.find((row) => row.label === city.district)?.report_count ?? 0] as const;
    }))
      .then((entries) => {
        if (!active) return;
        const counts: Record<string, number> = {};
        entries.forEach(([city, count]) => { counts[city] = count; });
        setCityCounts(counts);
      })
      .catch((err: unknown) => { if (active) setError(err instanceof Error ? err.message : "Could not load city report totals."); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [allowed, categoryId]);

  const cities = useMemo(() => MAJOR_CITIES.map((city) => ({ ...city, report_count: cityCounts[city.name] ?? 0 })).sort((a, b) => b.report_count - a.report_count || a.name.localeCompare(b.name)), [cityCounts]);
  const selected = cities.find((city) => city.name === selectedCity) ?? cities[0];
  const cityTotal = useMemo(() => cities.reduce((total, city) => total + city.report_count, 0), [cities]);
  const highest = Math.max(1, ...cities.map((city) => city.report_count));

  useEffect(() => {
    if (!allowed || !selected) return;
    let active = true;
    setBreakdownBusy(true);
    getPublicReportStatistics({ groupBy: "category", division: selected.division, district: selected.district, categoryId: "" })
      .then((results) => {
        if (!active) return;
        const totals = new Map<string, number>();
        results.forEach((row) => totals.set(row.label, row.report_count));
        setCategoryBreakdown(Array.from(totals, ([label, report_count]) => ({ label, report_count })).sort((a, b) => b.report_count - a.report_count || a.label.localeCompare(b.label)));
      })
      .catch(() => { if (active) setCategoryBreakdown([]); })
      .finally(() => { if (active) setBreakdownBusy(false); });
    return () => { active = false; };
  }, [allowed, selected]);

  if (loading || !allowed) return <ProfilePageLayout><div className="mx-auto max-w-5xl py-16 text-center text-sm text-slate-500">Checking moderator access…</div></ProfilePageLayout>;

  return <ProfilePageLayout>
    <div className="mx-auto max-w-7xl py-5 sm:py-8">
      <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-sm font-semibold text-teal-800">Moderator and admin workspace</p><h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-950">City safety overview</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">Explore Shabdhan reports tagged to city corporation areas in Bangladesh’s major cities. These totals describe reports submitted to Shabdhan; they are not verified crime rates or a measure of personal risk.</p></div>
        <label className="text-sm font-medium text-slate-700 sm:min-w-56">Category filter<select value={categoryId} onChange={(event) => setCategoryId(event.target.value)} className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5"><option value="">All categories</option><option value="uncategorized">Uncategorized</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
      </header>
      {error && <div role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</div>}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7" aria-label="Major city report counts">
        <div className="flex flex-wrap items-end justify-between gap-4"><div><h2 className="text-xl font-semibold text-slate-950">Major cities</h2><p className="mt-1 text-sm text-slate-600">Ordered by Shabdhan report count. Select a city for its category breakdown.</p></div><div className="rounded-2xl bg-emerald-50 px-5 py-3"><p className="text-xs font-medium text-emerald-900">Reports across listed cities</p><p className="mt-1 text-3xl font-bold tabular-nums text-emerald-950">{busy ? "…" : cityTotal.toLocaleString()}</p></div></div>
        <div className="mt-5 grid gap-3 lg:grid-cols-2">{cities.map((city) => <button key={city.name} type="button" aria-pressed={selectedCity === city.name} onClick={() => setSelectedCity(city.name)} className={`rounded-2xl border p-4 text-left transition ${selectedCity === city.name ? "border-teal-700 bg-teal-50/60 ring-1 ring-teal-700" : "border-slate-200 bg-white hover:border-teal-300 hover:bg-slate-50"}`}>
          <span className="flex items-center justify-between gap-3"><span className="font-semibold text-slate-900">{city.name}</span><span className="rounded-full bg-white px-3 py-1 text-sm font-semibold tabular-nums text-slate-800">{busy ? "…" : city.report_count.toLocaleString()}</span></span>
          <span className="mt-3 block h-2 overflow-hidden rounded-full bg-emerald-100"><span className="block h-full rounded-full bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-600" style={{ width: `${busy ? 0 : Math.max(city.report_count ? 8 : 0, (city.report_count / highest) * 100)}%` }} /></span>
          <span className="mt-2 block text-xs text-slate-500">{city.district} district · {city.corporations.length ? city.corporations.join(" · ") : "district-level location data"}</span>
        </button>)}</div>
        {busy && <p className="mt-4 text-sm text-slate-500">Loading city report counts…</p>}
      </section>
      <section className="mt-6 rounded-3xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-white p-5 shadow-sm sm:p-7" aria-label={`${selected?.name ?? "City"} live overview`}>
        <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-teal-800">Live overview</p><h2 className="mt-1 text-2xl font-bold text-slate-950">{selected?.name ?? "City"}</h2><p className="mt-1 text-sm text-slate-600">Report category breakdown for the selected city’s district, including city corporation and district-level location reports.</p></div><div className="rounded-2xl border border-white bg-white px-5 py-3 shadow-sm"><p className="text-xs text-slate-500">Reports in selected city</p><p className="mt-1 text-3xl font-bold tabular-nums text-teal-950">{busy ? "…" : (selected?.report_count ?? 0).toLocaleString()}</p></div></div>
        {breakdownBusy ? <p className="mt-5 text-sm text-slate-500">Updating category overview…</p> : categoryBreakdown.length ? <div className="mt-5 divide-y divide-emerald-100 overflow-hidden rounded-2xl border border-emerald-100 bg-white">{categoryBreakdown.map((row) => <div key={row.label} className="flex items-center justify-between gap-4 px-4 py-3"><span className="text-sm font-medium text-slate-800">{row.label}</span><span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold tabular-nums text-emerald-950">{row.report_count.toLocaleString()}</span></div>)}</div> : <p className="mt-5 rounded-2xl border border-dashed border-emerald-200 bg-white/70 p-5 text-sm text-slate-600">No reports match this city and category filter yet.</p>}
      </section>
    </div>
  </ProfilePageLayout>;
}
