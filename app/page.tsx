"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "./components/AuthProvider";
import BrandWordmark from "./components/BrandWordmark";
import UserRoleBadge from "./components/UserRoleBadge";
import { useAppearance } from "./components/AppearanceProvider";
import FeedNotifications from "./components/FeedNotifications";
import ReportPreviewDialog from "./components/ReportPreviewDialog";
import { formatPublicReportId } from "../shared/report-id";
import {
  getCategories,
  searchReports,
  setReportVote,
  type ApiReport,
  type Category,
} from "./lib/reports-api";

type CategoryFeed = {
  reports: ApiReport[];
  total: number;
};

type DemoReport = {
  id: string;
  subject: string;
  title: string;
  description: string;
};

type VoteDirection = 1 | -1;

const UNCATEGORIZED_CATEGORY_ID = "uncategorized";

const DEMO_REPORTS: DemoReport[][] = [
  [
    { id: "DEMO-01", subject: "Example Profile A", title: "Sample: an example profile lists conflicting service hours", description: "Fictional sample for the public feed. It describes a harmless information mismatch on an imaginary profile and makes no claim about a real person or organization." },
    { id: "DEMO-02", subject: "Example Page B", title: "Sample: an example page links to an outdated notice", description: "Fictional sample for the public feed. This imaginary page has an old notice link that a reader might want to check. No real account or institution is involved." },
    { id: "DEMO-03", subject: "Example Listing C", title: "Sample: an example listing has incomplete contact details", description: "Fictional sample for the public feed. It demonstrates how a report can describe missing public information without making an allegation about a real entity." },
  ],
  [
    { id: "DEMO-04", subject: "Example Service D", title: "Sample: an example service page has a broken contact form", description: "Fictional sample for the public feed. The contact form belongs to an imaginary service and is included only to demonstrate a category card and detail view." },
    { id: "DEMO-05", subject: "Example Notice E", title: "Sample: an example notice shows an expired deadline", description: "Fictional sample for the public feed. It illustrates how readers can add context about an outdated public notice. It is not a real report." },
  ],
  [
    { id: "DEMO-06", subject: "Example Organization F", title: "Sample: an example organization page needs an updated link", description: "Fictional sample for the public feed. This imaginary organization page points to an unavailable information page; no real organization or person is referenced." },
  ],
];

function SearchIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5">
      <circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" strokeWidth="1.7" />
      <path d="m16 16 4.3 4.3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

function MeIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5">
      <circle cx="12" cy="8" r="3.4" stroke="currentColor" strokeWidth="1.6" />
      <path d="M5.2 20a6.8 6.8 0 0 1 13.6 0" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function MenuIcon({ open }: { open: boolean }) {
  return open ? (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5">
      <path d="m6 6 12 12M18 6 6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  ) : (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5">
      <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function Chevron({ direction }: { direction: "left" | "right" }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-5 w-5">
      {direction === "left" ? (
        <path d="m12.5 4.5-5.5 5.5 5.5 5.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <path d="m7.5 4.5 5.5 5.5-5.5 5.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  );
}

function FeedActionIcon({
  name,
}: {
  name: "upvote" | "downvote" | "comment" | "corroborate" | "share";
}) {
  const common = {
    "aria-hidden": true as const,
    viewBox: "0 0 20 20",
    fill: "none",
    className: "h-4 w-4 shrink-0",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  if (name === "upvote") return <svg {...common}><path d="M10 16V4m-5 5 5-5 5 5" /></svg>;
  if (name === "downvote") return <svg {...common}><path d="M10 4v12m5-5-5 5-5-5" /></svg>;
  if (name === "comment") return <svg {...common}><path d="M16.5 14.5A7 7 0 0 1 5 15l-2 1 1-3A7 7 0 1 1 16.5 14.5Z" /></svg>;
  if (name === "corroborate") return <svg {...common}><path d="M10 2.5 16 5v4.3c0 3.5-2.4 6.4-6 8.2-3.6-1.8-6-4.7-6-8.2V5l6-2.5Z" /><path d="m7.3 9.8 1.8 1.8 3.7-3.8" /></svg>;
  return <svg {...common}><circle cx="15" cy="4.5" r="2" /><circle cx="5" cy="10" r="2" /><circle cx="15" cy="15.5" r="2" /><path d="m6.8 9 6.4-3.5M6.8 11l6.4 3.5" /></svg>;
}

function formatPublishedDate(value: string | null | undefined) {
  if (!value) return "";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

export default function Home() {
  const { user, logout } = useAuth();
  const { theme: feedTheme, setTheme: setFeedTheme } = useAppearance();
  const [categories, setCategories] = useState<Category[]>([]);
  const [feeds, setFeeds] = useState<Record<string, CategoryFeed>>({});
  const [categoryLoading, setCategoryLoading] = useState<Record<string, boolean>>({});
  const [categoryErrors, setCategoryErrors] = useState<Record<string, string>>({});
  const loadedFeedWindows = useRef(new Set<string>());
  const pendingFeedWindows = useRef(new Set<string>());
  const [activeIndexes, setActiveIndexes] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [feedAdvanceMode, setFeedAdvanceMode] = useState<"one" | "all">("one");
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchMatches, setSearchMatches] = useState<ApiReport[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const searchPanelRef = useRef<HTMLFormElement>(null);
  const [selectedDemo, setSelectedDemo] = useState<DemoReport | null>(null);
  const [selectedReport, setSelectedReport] = useState<ApiReport | null>(null);
  const [pendingVote, setPendingVote] = useState<string | null>(null);
  const [voteErrors, setVoteErrors] = useState<Record<string, string>>({});
  const [shareFeedback, setShareFeedback] = useState<Record<string, string>>({});
  const [copiedDemoId, setCopiedDemoId] = useState<string | null>(null);
  const [cardsPerPage, setCardsPerPage] = useState(1);
  const [feedCardSize, setFeedCardSize] = useState<"large" | "medium" | "small">("large");
  const [feedCategoryColumns, setFeedCategoryColumns] = useState<"one" | "two">("one");

  useEffect(() => {
    try {
      const savedAdvanceMode = window.localStorage.getItem("shabdhan-feed-advance-mode");
      if (savedAdvanceMode === "one" || savedAdvanceMode === "all") setFeedAdvanceMode(savedAdvanceMode);
      const savedCardSize = window.localStorage.getItem("shabdhan-feed-card-size");
      if (savedCardSize === "large" || savedCardSize === "medium" || savedCardSize === "small") setFeedCardSize(savedCardSize);
      const savedCategoryColumns = window.localStorage.getItem("shabdhan-feed-category-columns");
      if (savedCategoryColumns === "one" || savedCategoryColumns === "two") setFeedCategoryColumns(savedCategoryColumns);
    } catch {
      // Keep the defaults if browser storage is unavailable.
    }
    setPreferencesLoaded(true);
  }, []);

  useEffect(() => {
    if (!preferencesLoaded) return;
    try {
      window.localStorage.setItem("shabdhan-feed-advance-mode", feedAdvanceMode);
      window.localStorage.setItem("shabdhan-feed-card-size", feedCardSize);
      window.localStorage.setItem("shabdhan-feed-category-columns", feedCategoryColumns);
    } catch {
      // The controls still work for this visit when storage is unavailable.
    }
  }, [feedAdvanceMode, feedCardSize, feedCategoryColumns, preferencesLoaded]);

  useEffect(() => {
    const updateCardsPerPage = () => {
      const width = window.innerWidth;
      const aspectRatio = window.innerWidth / window.innerHeight;
      if (width < 768) {
        setCardsPerPage(1);
        return;
      }
      if (aspectRatio < 16 / 9) {
        setCardsPerPage(2);
        return;
      }

      // Wide screens fit 3 cards at 16:9, scaling up to 7 at 32:9.
      const baseColumns = Math.min(7, 3 + Math.floor(((aspectRatio - 16 / 9) / (16 / 9)) * 4));
      const sizeAdjustment = feedCardSize === "small" ? 3 : feedCardSize === "medium" ? 1 : 0;
      setCardsPerPage(Math.min(7, baseColumns + sizeAdjustment));
    };
    updateCardsPerPage();
    window.addEventListener("resize", updateCardsPerPage);
    return () => window.removeEventListener("resize", updateCardsPerPage);
  }, [feedCardSize]);

  useEffect(() => {
    if (!menuOpen || window.innerWidth >= 768) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!searchOpen) return;
    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (!searchPanelRef.current?.contains(event.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("pointerdown", closeOnOutsidePointer);
    return () => document.removeEventListener("pointerdown", closeOnOutsidePointer);
  }, [searchOpen]);

  useEffect(() => {
    const query = searchQuery.trim();
    if (!searchOpen || query.length < 2) {
      setSearchMatches([]);
      setSearchLoading(false);
      setSearchError("");
      return;
    }

    let cancelled = false;
    setSearchMatches([]);
    setSearchLoading(true);
    setSearchError("");
    const timer = window.setTimeout(() => {
      void searchReports({ search: query, limit: 5 })
        .then((response) => {
          if (!cancelled) setSearchMatches(response.reports);
        })
        .catch((searchFailure) => {
          if (!cancelled) {
            setSearchMatches([]);
            setSearchError(searchFailure instanceof Error ? searchFailure.message : "Search is unavailable right now.");
          }
        })
        .finally(() => {
          if (!cancelled) setSearchLoading(false);
        });
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [searchOpen, searchQuery]);

  useEffect(() => {
    if (!menuOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);

  const loadCategoryFeed = useCallback(async (categoryId: string, startIndex: number, total: number) => {
    const reportCount = Math.min(cardsPerPage, Math.max(0, total - startIndex));
    if (reportCount === 0) return;
    const windowKey = `${categoryId}:${startIndex}:${reportCount}`;
    if (loadedFeedWindows.current.has(windowKey) || pendingFeedWindows.current.has(windowKey)) return;

    pendingFeedWindows.current.add(windowKey);
    setCategoryLoading((current) => ({ ...current, [categoryId]: true }));
    setCategoryErrors((current) => ({ ...current, [categoryId]: "" }));
    try {
      // Fetch only the cards in this category's currently visible carousel window.
      // A one-item page lets us request any carousel offset without downloading
      // the reports before it.
      const pages = await Promise.all(Array.from({ length: reportCount }, (_, offset) =>
        searchReports({ categoryId, page: startIndex + offset + 1, limit: 1 })
      ));
      const reports = pages.flatMap((page) => page.reports);
      setFeeds((current) => {
        const existing = current[categoryId]?.reports ?? [];
        const cachedReports = existing.slice();
        reports.forEach((report, offset) => {
          cachedReports[startIndex + offset] = report;
        });
        return {
          ...current,
          [categoryId]: { reports: cachedReports, total: pages[0]?.pagination.total ?? total },
        };
      });
      loadedFeedWindows.current.add(windowKey);
    } catch (loadError) {
      setCategoryErrors((current) => ({
        ...current,
        [categoryId]: loadError instanceof Error ? loadError.message : "Could not load this category.",
      }));
    } finally {
      pendingFeedWindows.current.delete(windowKey);
      setCategoryLoading((current) => ({ ...current, [categoryId]: false }));
    }
  }, [cardsPerPage]);

  const loadFeed = useCallback(async () => {
    setLoading(true);
    setError("");
    loadedFeedWindows.current.clear();
    try {
      let activeCategories: Category[];
      try {
        const response = await getCategories();
        activeCategories = response.categories
          .filter((category) => category.is_active && (category.report_count ?? 0) > 0);
      } catch {
        // Keep the public feed usable if the category endpoint is temporarily unavailable.
        const recent = await searchReports({ limit: 100 });
        const derived = new Map<string, Category>();
        for (const report of recent.reports) {
          if (!report.category?.id) continue;
          const existing = derived.get(report.category.id);
          derived.set(report.category.id, {
            ...report.category,
            is_active: true,
            report_count: (existing?.report_count ?? 0) + 1,
          });
        }
        activeCategories = Array.from(derived.values());
      }
      let uncategorizedCategory: Category | null = null;
      let uncategorizedFeed: CategoryFeed | null = null;
      try {
        const result = await searchReports({ categoryId: UNCATEGORIZED_CATEGORY_ID, page: 1, limit: 1 });
        if (result.pagination.total > 0) {
          uncategorizedCategory = {
            id: UNCATEGORIZED_CATEGORY_ID,
            name: "Uncategorized",
            description: "Public reports that have not been assigned a category.",
            is_active: true,
            report_count: result.pagination.total,
          };
          uncategorizedFeed = { reports: result.reports, total: result.pagination.total };
          loadedFeedWindows.current.add(`${UNCATEGORIZED_CATEGORY_ID}:0:1`);
        }
      } catch {
        // Older API versions may not support uncategorized filtering.
      }

      setCategories(uncategorizedCategory ? [...activeCategories, uncategorizedCategory] : activeCategories);
      setFeeds(uncategorizedFeed ? { [UNCATEGORIZED_CATEGORY_ID]: uncategorizedFeed } : {});
      setActiveIndexes({});
      setCategoryErrors({});
    } catch {
      setError("We couldn’t load the public feed. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFeed();
  }, [loadFeed]);

  useEffect(() => {
    if (loading || error || categories.length === 0 || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const categoryId = (entry.target as HTMLElement).dataset.feedCategory;
        const category = categories.find((item) => item.id === categoryId);
        if (!categoryId || !category) continue;
        void loadCategoryFeed(categoryId, activeIndexes[categoryId] ?? 0, category.report_count ?? 0);
      }
    }, { rootMargin: "240px 0px" });

    document.querySelectorAll<HTMLElement>("[data-feed-category]").forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [categories, activeIndexes, loading, error, loadCategoryFeed]);
  function moveReport(categoryId: string, direction: -1 | 1, count: number) {
    setActiveIndexes((current) => {
      const index = current[categoryId] ?? 0;
      const maxStart = Math.max(0, count - cardsPerPage);
      const step = feedAdvanceMode === "all" ? cardsPerPage : 1;
      const nextIndex = direction < 0 ? index - step : index + step;
      return { ...current, [categoryId]: Math.max(0, Math.min(maxStart, nextIndex)) };
    });
  }

  async function handleVote(report: ApiReport, direction: VoteDirection) {
    if (!user || pendingVote) return;
    const nextVote = report.current_user_vote === direction ? null : direction;
    setPendingVote(report.id);
    setVoteErrors((current) => ({ ...current, [report.id]: "" }));
    try {
      const response = await setReportVote(report.id, nextVote);
      setFeeds((current) => Object.fromEntries(Object.entries(current).map(([categoryId, feed]) => [
        categoryId,
        { ...feed, reports: feed.reports.map((item) => item.id === report.id ? {
          ...item,
          upvote_count: response.upvote_count,
          downvote_count: response.downvote_count,
          current_user_vote: response.vote,
        } : item) },
      ])));
    } catch (error) {
      setVoteErrors((current) => ({ ...current, [report.id]: error instanceof Error ? error.message : "Could not save your vote." }));
    } finally {
      setPendingVote(null);
    }
  }

  async function handleShare(report: ApiReport) {
    const url = `${window.location.origin}/reports/${report.id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: report.title, url });
        setShareFeedback((current) => ({ ...current, [report.id]: "Shared" }));
      } else {
        await navigator.clipboard.writeText(url);
        setShareFeedback((current) => ({ ...current, [report.id]: "Link copied" }));
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      try {
        await navigator.clipboard.writeText(url);
        setShareFeedback((current) => ({ ...current, [report.id]: "Link copied" }));
      } catch {
        setShareFeedback((current) => ({ ...current, [report.id]: "Could not copy link" }));
      }
    }
  }

  async function handleShareDemo(demo: DemoReport) {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/`);
      setCopiedDemoId(demo.id);
      window.setTimeout(() => setCopiedDemoId(null), 2000);
    } catch {
      setCopiedDemoId(null);
    }
  }

  const visibleCategories = categories.filter((category) => category.report_count === undefined || category.report_count > 0 || (feeds[category.id]?.total ?? 0) > 0);
  const sampleCategories = categories.slice(0, 3);
  const sampleCategoryNames = ["Online information", "Public services", "Community notices"];
  while (sampleCategories.length < 3) {
    const index = sampleCategories.length;
    sampleCategories.push({
      id: `sample-category-${index + 1}`,
      name: `${sampleCategoryNames[index]} · sample`,
      description: "Fictional category used for the feed preview.",
      is_active: true,
    });
  }
  const demoMode = !loading && !error && visibleCategories.length === 0;
  const categorySections = demoMode ? sampleCategories : visibleCategories;

  return (
    <main data-feed-theme={feedTheme} className="feed-root flex min-h-screen flex-col bg-[#f2f6f5] text-[#1e2c2b]">
      <header className="relative sticky top-0 z-[70] border-b border-[#e0eae8] bg-[#fbfdfd]/95 backdrop-blur-xl">
        <div className="mx-auto flex h-[68px] w-full items-center gap-3 px-4 sm:px-6 lg:px-8 xl:px-10">
          <Link href="/" aria-label="Shabdhan feed" className="flex shrink-0 items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#123d3b] text-sm font-bold text-[#e1f3ef]">S</span>
            <BrandWordmark className="text-lg font-semibold tracking-[-0.04em]" />
          </Link>

          <nav aria-label="Main navigation" className="ml-auto flex items-center gap-1.5">
            <a href="#public-feed" className="hidden rounded-full bg-[#e7f1ef] px-3.5 py-2 text-sm font-semibold text-[#245c58] sm:inline-flex">Feed</a>
            {!user && <Link href="/how-to-use" aria-label="How to use Shabdhan" title="How to use Shabdhan" className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#455e5c] transition hover:bg-[#e7f1ef]"><span aria-hidden="true" className="flex h-5 w-5 items-center justify-center rounded-full border border-current text-xs font-bold">?</span></Link>}
            <button type="button" aria-label={searchOpen ? "Close search" : "Open search"} aria-expanded={searchOpen} onClick={() => setSearchOpen(searchOpen ? false : true)} className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#455e5c] transition hover:bg-[#e7f1ef]">
              <SearchIcon />
            </button>
            {user && (
              <Link href="/create-report" aria-label="Create a report" className="inline-flex h-10 items-center justify-center rounded-full bg-[#123d3b] px-3.5 text-sm font-semibold text-white transition hover:bg-[#1e615b] sm:px-4">
                <span className="sm:hidden">+</span><span className="hidden sm:inline">+ Create</span>
              </Link>
            )}
            {user && <FeedNotifications />}
            <Link href={user ? "/me" : "/login?next=%2Fme"} aria-label="Me" title="Me" className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#455e5c] transition hover:bg-[#e7f1ef]">
              <MeIcon />
            </Link>
            <button type="button" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)} className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#455e5c] transition hover:bg-[#e7f1ef]">
              <MenuIcon open={menuOpen} />
            </button>
          </nav>
        </div>
        {searchOpen && <form ref={searchPanelRef} action="/search" method="get" role="search" className="absolute left-1/2 top-[calc(100%+0.5rem)] z-[75] w-[min(42rem,calc(100vw-2rem))] -translate-x-1/2 rounded-2xl border border-[#dde9e7] bg-white p-3 shadow-[0_18px_50px_rgba(20,36,26,.16)]">
          <div className="flex items-center gap-3">
            <label htmlFor="feed-search-query" className="sr-only">Search reports</label>
            <input id="feed-search-query" name="q" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search Reports, People or Entities" autoFocus className="min-w-0 flex-1 rounded-xl border border-[#e0eae8] bg-[#fbfdfd] px-4 py-3 text-sm text-[#1d3837] outline-none placeholder:text-[#899c99] focus:border-[#62918b]" />
            <button type="submit" aria-label="See all search results" disabled={!searchQuery.trim()} className="rounded-xl bg-[#123d3b] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#1e615b] disabled:cursor-not-allowed disabled:opacity-50">Search</button>
            <button type="button" aria-label="Close search" onClick={() => { setSearchOpen(false); setSearchQuery(""); }} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#455e5c] transition hover:bg-[#e7f1ef]"><MenuIcon open /></button>
          </div>
          {searchQuery.trim().length < 2 ? null : searchLoading ? <p role="status" className="px-3 pb-1 pt-3 text-sm text-[#788279]">Searching reports…</p> : searchError ? <p role="alert" className="px-3 pb-1 pt-3 text-sm text-rose-700">{searchError}</p> : searchMatches.length === 0 ? <p className="px-3 pb-1 pt-3 text-sm text-[#788279]">No matching reports found.</p> : <div className="mt-2 max-h-[min(60vh,24rem)] overflow-y-auto border-t border-[#e8f2f0] pt-2">
            {searchMatches.map((report) => <Link key={report.id} href={`/reports/${report.id}`} onClick={() => setSearchOpen(false)} className="block rounded-xl px-3 py-3 transition hover:bg-[#f1f6f5]"><span className="block truncate text-sm font-semibold text-[#1d3837]">{report.title}</span><span className="mt-1 flex flex-wrap gap-x-2 text-xs text-[#788279]"><span>{report.category?.name ?? "Uncategorized"}</span><span aria-hidden="true">·</span><span>{report.social_account?.id ? `${report.social_account.platform} · @${report.social_account.username}` : report.incident_type === "OFFLINE" ? "Offline incident" : `Online · ${report.incident_platform}`}</span></span></Link>)}
            <Link href={`/search?q=${encodeURIComponent(searchQuery.trim())}`} onClick={() => setSearchOpen(false)} className="mt-1 block rounded-xl px-3 py-3 text-sm font-semibold text-[#245c58] hover:bg-[#e7f1ef]">See all results for “{searchQuery.trim()}”</Link>
          </div>}
        </form>}
        {menuOpen && <button type="button" aria-label="Close menu" onClick={() => setMenuOpen(false)} className="fixed inset-0 z-[60] hidden bg-transparent md:block" />}
        {menuOpen && <section aria-label="Navigation menu" className="absolute right-3 top-[calc(100%+0.5rem)] z-[70] hidden max-h-[calc(100dvh-5rem)] w-[min(22rem,calc(100vw-1.5rem))] overflow-y-auto rounded-2xl border border-[#e0eae8] bg-[#fbfdfd] p-4 shadow-[0_18px_50px_rgba(20,36,26,.18)] md:block">
          <div className="flex items-center justify-between border-b border-[#e3eeec] px-2 pb-3">
            <h2 className="text-base font-semibold text-[#1d3837]">Menu</h2>
            <button type="button" aria-label="Close menu" onClick={() => setMenuOpen(false)} className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#455e5c] hover:bg-[#e7f1ef]"><MenuIcon open /></button>
          </div>
          <nav aria-label="Menu links" className="mt-2 grid grid-cols-1 gap-1">
            <Link href={user ? "/me" : "/login?next=%2Fme"} onClick={() => setMenuOpen(false)} className="flex items-center justify-between rounded-xl px-3 py-3 text-sm font-medium hover:bg-[#edf4f2]"><span>Me</span>{user && <UserRoleBadge role={user.role} />}</Link>
            <section aria-label="Appearance settings" className="rounded-xl px-3 py-1">
              <button type="button" aria-expanded={appearanceOpen} onClick={() => setAppearanceOpen((open) => !open)} className="flex w-full items-center justify-between rounded-xl py-1.5 text-left text-sm font-semibold text-[#1d3837] hover:bg-[#edf4f2]">
                Appearance <span aria-hidden="true" className={`transition-transform ${appearanceOpen ? "rotate-180" : ""}`}>⌄</span>
              </button>
              {appearanceOpen && <div className="space-y-3 px-1 pb-2 pt-2">
                <label className="block text-xs font-medium text-[#586c69]">Theme
                  <select value={feedTheme} onChange={(event) => setFeedTheme(event.target.value as "light" | "dark")} className="mt-1 block w-full rounded-lg border border-[#dbe7e5] bg-white px-3 py-2 text-sm text-[#1d3837]">
                    <option value="light">Light</option>
                    <option value="dark">Dark</option>
                  </select>
                </label>
                <label className="block text-xs font-medium text-[#586c69]">Card size
                  <select value={feedCardSize} onChange={(event) => setFeedCardSize(event.target.value as "large" | "medium" | "small")} className="mt-1 block w-full rounded-lg border border-[#dbe7e5] bg-white px-3 py-2 text-sm text-[#1d3837]">
                    <option value="large">Large</option>
                    <option value="medium">Medium</option>
                    <option value="small">Small</option>
                  </select>
                </label>
                <label className="block text-xs font-medium text-[#586c69]">Categories side by side
                  <select value={feedCategoryColumns} onChange={(event) => setFeedCategoryColumns(event.target.value as "one" | "two")} className="mt-1 block w-full rounded-lg border border-[#dbe7e5] bg-white px-3 py-2 text-sm text-[#1d3837]">
                    <option value="one">One category</option>
                    <option value="two">Two categories</option>
                  </select>
                </label>
                <label className="block text-xs font-medium text-[#586c69]">Move by
                  <select value={feedAdvanceMode} onChange={(event) => setFeedAdvanceMode(event.target.value as "one" | "all")} className="mt-1 block w-full rounded-lg border border-[#dbe7e5] bg-white px-3 py-2 text-sm text-[#1d3837]">
                    <option value="one">One card</option>
                    <option value="all">Whole row</option>
                  </select>
                </label>
              </div>}
            </section>
            <Link href="/search" onClick={() => setMenuOpen(false)} className="rounded-xl px-3 py-3 text-sm font-medium hover:bg-[#edf4f2]">Advanced search</Link>
            <Link href="/categories" onClick={() => setMenuOpen(false)} className="rounded-xl px-3 py-3 text-sm font-medium hover:bg-[#edf4f2]">Browse categories</Link>
            <Link href="/how-to-use" onClick={() => setMenuOpen(false)} className="rounded-xl px-3 py-3 text-sm font-medium hover:bg-[#edf4f2]">How to use Shabdhan</Link>
            <Link href="/how-to-save-webpage" onClick={() => setMenuOpen(false)} className="rounded-xl px-3 py-3 text-sm font-medium hover:bg-[#edf4f2]">How to save a webpage</Link>
            <Link href="/my-bangladesh" onClick={() => setMenuOpen(false)} className="site-bangladesh-link rounded-xl px-3 py-3 text-sm font-semibold text-[#F42A41] hover:bg-[#edf4f2]">আমার বাংলাদেশ</Link>
            {user ? <>{(user.role === "MODERATOR" || user.role === "ADMIN") && <Link href="/dashboard" onClick={() => setMenuOpen(false)} className="rounded-xl px-3 py-3 text-sm font-medium hover:bg-[#edf4f2]">Dashboard</Link>}<Link href="/create-report" onClick={() => setMenuOpen(false)} className="rounded-xl px-3 py-3 text-sm font-medium hover:bg-[#edf4f2]">Create a report</Link><button type="button" onClick={() => { setMenuOpen(false); logout(); }} className="mt-2 rounded-xl border-t border-[#e3eeec] px-3 py-3 text-left text-sm font-semibold text-rose-800 hover:bg-rose-50">Log out</button></> : <><Link href="/login" onClick={() => setMenuOpen(false)} className="rounded-xl px-3 py-3 text-sm font-medium hover:bg-[#edf4f2]">Log in</Link><Link href="/apply" onClick={() => setMenuOpen(false)} className="rounded-xl px-3 py-3 text-sm font-medium hover:bg-[#edf4f2]">Apply for membership</Link></>}
          </nav>
        </section>}
      </header>

      {menuOpen && <section role="dialog" aria-modal="true" aria-label="Menu" className="fixed inset-0 z-[80] flex flex-col bg-[#f2f6f5] md:hidden">
        <header className="flex h-[68px] shrink-0 items-center justify-between border-b border-[#e0eae8] bg-[#fbfdfd] px-4">
          <div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#123d3b] text-sm font-bold text-[#e1f3ef]">S</span><h1 className="text-lg font-semibold text-[#1d3837]">Menu</h1></div>
          <button type="button" aria-label="Close menu" onClick={() => setMenuOpen(false)} className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#455e5c] hover:bg-[#e7f1ef]"><MenuIcon open /></button>
        </header>
        <div className="flex-1 overflow-y-auto p-4">
          {user && <div className="mb-2 px-3 py-2"><div className="flex flex-wrap items-center gap-2"><p className="text-sm font-semibold text-[#1d3837]">{user.username}</p><UserRoleBadge role={user.role} /></div><p className="mt-1 text-xs text-[#788279]">Signed in to Shabdhan</p></div>}
          <nav aria-label="Menu links" className="grid grid-cols-1 gap-0.5">
            <Link href={user ? "/me" : "/login?next=%2Fme"} onClick={() => setMenuOpen(false)} className="flex items-center justify-between rounded-xl px-3 py-3 text-sm font-medium hover:bg-[#edf4f2]"><span>Me</span>{user && <UserRoleBadge role={user.role} />}</Link>
            <section aria-label="Appearance settings" className="rounded-xl px-3 py-1">
              <button type="button" aria-expanded={appearanceOpen} onClick={() => setAppearanceOpen((open) => !open)} className="flex w-full items-center justify-between rounded-xl py-2 text-left text-sm font-semibold text-[#1d3837] hover:bg-[#edf4f2]">
                Appearance <span aria-hidden="true" className={`transition-transform ${appearanceOpen ? "rotate-180" : ""}`}>⌄</span>
              </button>
              {appearanceOpen && <div className="space-y-4 px-3 pb-2 pt-2">
                <label className="block text-xs font-medium text-[#586c69]">Theme
                  <select value={feedTheme} onChange={(event) => setFeedTheme(event.target.value as "light" | "dark")} className="mt-1 block w-full rounded-lg border border-[#dbe7e5] bg-white px-3 py-2 text-sm text-[#1d3837]">
                    <option value="light">Light</option>
                    <option value="dark">Dark</option>
                  </select>
                </label>
                <label className="block text-xs font-medium text-[#586c69]">Card size
                  <select value={feedCardSize} onChange={(event) => setFeedCardSize(event.target.value as "large" | "medium" | "small")} className="mt-1 block w-full rounded-lg border border-[#dbe7e5] bg-white px-3 py-2 text-sm text-[#1d3837]">
                    <option value="large">Large</option>
                    <option value="medium">Medium</option>
                    <option value="small">Small</option>
                  </select>
                </label>
                <label className="block text-xs font-medium text-[#586c69]">Categories side by side
                  <select value={feedCategoryColumns} onChange={(event) => setFeedCategoryColumns(event.target.value as "one" | "two")} className="mt-1 block w-full rounded-lg border border-[#dbe7e5] bg-white px-3 py-2 text-sm text-[#1d3837]">
                    <option value="one">One category</option>
                    <option value="two">Two categories</option>
                  </select>
                </label>
                <label className="block text-xs font-medium text-[#586c69]">Move by
                  <select value={feedAdvanceMode} onChange={(event) => setFeedAdvanceMode(event.target.value as "one" | "all")} className="mt-1 block w-full rounded-lg border border-[#dbe7e5] bg-white px-3 py-2 text-sm text-[#1d3837]">
                    <option value="one">One card</option>
                    <option value="all">Whole row</option>
                  </select>
                </label>
              </div>}
            </section>
            <Link href="/search" onClick={() => setMenuOpen(false)} className="rounded-xl px-3 py-3 text-sm font-medium hover:bg-[#edf4f2]">Advanced search</Link>
            <Link href="/categories" onClick={() => setMenuOpen(false)} className="rounded-xl px-3 py-3 text-sm font-medium hover:bg-[#edf4f2]">Browse categories</Link>
            <Link href="/how-to-use" onClick={() => setMenuOpen(false)} className="rounded-xl px-3 py-3 text-sm font-medium hover:bg-[#edf4f2]">How to use Shabdhan</Link>
            <Link href="/how-to-save-webpage" onClick={() => setMenuOpen(false)} className="rounded-xl px-3 py-3 text-sm font-medium hover:bg-[#edf4f2]">How to save a webpage</Link>
            <Link href="/my-bangladesh" onClick={() => setMenuOpen(false)} className="site-bangladesh-link rounded-xl px-3 py-3 text-sm font-semibold text-[#F42A41] hover:bg-[#edf4f2]">আমার বাংলাদেশ</Link>
            {user ? <>{(user.role === "MODERATOR" || user.role === "ADMIN") && <Link href="/dashboard" onClick={() => setMenuOpen(false)} className="rounded-xl px-3 py-3 text-sm font-medium hover:bg-[#edf4f2]">Dashboard</Link>}<Link href="/create-report" onClick={() => setMenuOpen(false)} className="rounded-xl px-3 py-3 text-sm font-medium hover:bg-[#edf4f2]">Create a report</Link><button type="button" onClick={() => { setMenuOpen(false); logout(); }} className="mt-2 rounded-xl border-t border-[#e3eeec] px-3 py-3 text-left text-sm font-semibold text-rose-800 hover:bg-rose-50">Log out</button></> : <><Link href="/login" onClick={() => setMenuOpen(false)} className="rounded-xl px-3 py-3 text-sm font-medium hover:bg-[#edf4f2]">Log in</Link><Link href="/apply" onClick={() => setMenuOpen(false)} className="rounded-xl px-3 py-3 text-sm font-medium hover:bg-[#edf4f2]">Apply for membership</Link></>}
          </nav>
          {user && <Link href="/create-report" onClick={() => setMenuOpen(false)} className="mt-4 block rounded-2xl bg-[#123d3b] px-4 py-4 text-center text-sm font-semibold text-white hover:bg-[#1e615b]">+ Create a report</Link>}
        </div>
      </section>}

      <section id="public-feed" aria-label="Recent reports by category" className="mx-auto w-full max-w-5xl flex-1 px-4 pt-5 pb-16 sm:px-6 lg:max-w-none lg:px-8 xl:px-10">
        {error && (
          <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">
            <p>{error}</p>
            <button type="button" onClick={() => void loadFeed()} className="mt-2 font-semibold underline underline-offset-2">Try again</button>
          </div>
        )}

        {loading && (
          <div role="status" aria-live="polite" aria-label="Loading the public feed" className="space-y-6">
            <div className="rounded-3xl border border-[#dce8e6] bg-white p-5 sm:p-7">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#e7f2f0] text-lg font-bold text-[#176e66]">S</span>
                <div>
                  <p className="text-base font-semibold text-[#1d3837]">Loading the public feed</p>
                  <p className="mt-1 text-sm text-[#70827f]">Fetching recent reports and their categories. This can take a moment on a slow connection.</p>
                </div>
                <span aria-hidden="true" className="ml-auto h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-[#d7e8e5] border-t-[#147c72]" />
              </div>
            </div>
            {[0, 1].map((section) => (
              <section key={section} aria-hidden="true" className="space-y-3">
                <div className="h-6 w-36 animate-pulse rounded bg-[#e7f0ee]" />
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {[0, 1, 2].map((card) => <div key={card} className="min-h-48 animate-pulse rounded-2xl border border-[#dfeae8] bg-white p-4">
                    <div className="h-3 w-24 rounded bg-[#e7f0ee]" />
                    <div className="mt-5 h-5 w-4/5 rounded bg-[#e7f0ee]" />
                    <div className="mt-3 h-3 w-2/5 rounded bg-[#f0f5f4]" />
                    <div className="mt-6 h-10 rounded-xl bg-[#f0f5f4]" />
                  </div>)}
                </div>
              </section>
            ))}
          </div>
        )}

        {!loading && !error && visibleCategories.length === 0 && !demoMode && (
          <div className="rounded-3xl border border-[#dce8e6] bg-white p-7 text-center sm:p-10">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e7f2f0] text-xl text-[#2f6962]">S</span>
            <h2 className="mt-4 text-xl font-semibold tracking-tight text-[#1d3837]">No public reports yet</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#70827f]">Reports appear in the feed after moderators review and publish them. Check back soon or search the public index.</p>
            <Link href="/search" className="mt-5 inline-flex rounded-full bg-[#123d3b] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1e615b]">Search reports</Link>
          </div>
        )}

        {!loading && !error && <div className={`feed-category-layout feed-category-columns-${feedCategoryColumns}`}>{categorySections.map((category) => {
          const feed = feeds[category.id] ?? { reports: [], total: 0 };
          const index = activeIndexes[category.id] ?? 0;
          const demoCategoryIndex = sampleCategories.findIndex((item) => item.id === category.id);
          const demoReports = demoMode ? DEMO_REPORTS[demoCategoryIndex] ?? [] : [];
          const count = demoMode ? demoReports.length : category.report_count ?? feed.total;
          const shownCount = Math.min(cardsPerPage, Math.max(0, count - index));
          const shownDemoReports = demoReports.slice(index, index + cardsPerPage);
          const shownReports = demoMode ? [] : feed.reports.slice(index, index + cardsPerPage).filter((report): report is ApiReport => Boolean(report));

          return (
            <section key={category.id} data-feed-category={category.id} aria-label={`${category.name} reports`} className="mb-6 sm:mb-7">
              <div className="mb-2 flex items-center justify-between gap-3 px-1 py-1">
                <div className="min-w-0">
                  <h2 className="truncate text-lg font-semibold tracking-[-0.02em] text-[#243b39]"><Link href={`/categories/${encodeURIComponent(category.id)}`} className="rounded-sm hover:text-[#4e817d] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4e817d]">{category.name}<span className="sr-only"> — view all reports in this category</span></Link></h2>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="mr-1 text-xs tabular-nums text-[#758b87]">{shownCount ? `${index + 1}${shownCount > 1 ? `–${index + shownCount}` : ""}` : 0} / {count}</span>
                  <button type="button" aria-label={`Previous ${category.name} reports`} onClick={() => moveReport(category.id, -1, count)} disabled={index === 0} className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#dbe7e5] text-[#3e5c59] transition hover:bg-[#eef5f3] disabled:cursor-not-allowed disabled:opacity-35"><Chevron direction="left" /></button>
                  <button type="button" aria-label={`Next ${category.name} reports`} onClick={() => moveReport(category.id, 1, count)} disabled={index + cardsPerPage >= count} className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#dbe7e5] text-[#3e5c59] transition hover:bg-[#eef5f3] disabled:cursor-not-allowed disabled:opacity-35"><Chevron direction="right" /></button>
                </div>
              </div>

              {demoMode ? (
                <div className={`feed-report-grid feed-columns-${Math.max(1, shownCount)}`}>
                {shownDemoReports.map((demoReport) => <article key={demoReport.id} className="relative flex min-w-0 flex-col rounded-2xl border border-[#e8f2f0] bg-white p-3 sm:p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#f4eddb] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#705a28]">Demo only · fictional</span>
                    <span className="text-xs text-[#879a97]">Not a verified report</span>
                  </div>
                  <p className="mt-3 text-xs font-medium text-[#506764]">{demoReport.subject}</p>
                  <h3 className="mt-1.5 text-base font-semibold leading-6 tracking-[-0.02em] text-[#1d3837]"><button type="button" onClick={() => setSelectedDemo(demoReport)} className="text-left after:absolute after:inset-0 after:content-[''] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#4e817d]">{demoReport.title}<span className="sr-only"> — open sample details</span></button></h3>
                  <p className="mt-2 line-clamp-2 text-xs leading-5 text-[#667c79]">{demoReport.description}</p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#e8f2f0] pt-3">
                    <span className="text-[11px] text-[#899c99]">Sample ID: {demoReport.id}</span>
                  </div>
                  <div className="relative z-10 mt-auto flex flex-wrap items-center gap-2 border-t border-[#e8f2f0] pt-4" aria-label="Sample actions">
                    <button type="button" disabled aria-label="Upvote sample, 0 votes" className="inline-flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-full border border-[#e0eae8] px-2.5 text-xs font-semibold text-[#879a97]" title="Voting is disabled for fictional samples"><FeedActionIcon name="upvote" /><span className="tabular-nums">0</span></button>
                    <button type="button" disabled aria-label="Downvote sample, 0 votes" className="inline-flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-full border border-[#e0eae8] px-2.5 text-xs font-semibold text-[#879a97]" title="Voting is disabled for fictional samples"><FeedActionIcon name="downvote" /><span className="tabular-nums">0</span></button>
                    <button type="button" disabled aria-label="Comment on sample" className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e0eae8] text-[#879a97]" title="Comments are disabled for fictional samples"><FeedActionIcon name="comment" /></button>
                    <button type="button" disabled aria-label="Corroborate sample" className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e0eae8] text-[#879a97]" title="Corroboration is disabled for fictional samples"><FeedActionIcon name="corroborate" /></button>
                    <button type="button" aria-label="Share sample feed" title={copiedDemoId === demoReport.id ? "Feed link copied" : "Share sample feed"} onClick={() => void handleShareDemo(demoReport)} className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#dbe7e5] text-[#3e5c59] hover:bg-[#eef5f3]"><FeedActionIcon name="share" /></button>
                  </div>
                </article>)}
                </div>
              ) : shownReports.length ? (
                <div className={`feed-report-grid feed-columns-${Math.max(1, shownCount)}`}>
                {shownReports.map((report) => {
                  const accountName = report.social_account?.display_name || report.social_account?.username;
                  const publicReportHex = formatPublicReportId(
                    report.public_report_category_code,
                    report.public_report_number
                  ).split("-").at(-1) ?? "";
                  return <article key={report.id} className="relative flex min-w-0 flex-col rounded-2xl border border-[#e8f2f0] bg-white p-3 sm:p-4">
                  {report.preview_image_url && <img src={report.preview_image_url} alt={`Evidence image for ${report.title}`} loading="lazy" decoding="async" className="mb-3 aspect-[4/3] w-full rounded-xl bg-[#e7f1ef] object-cover" />}
                  <div className="flex min-w-0 items-center justify-between gap-2">
                    <h3 className="min-w-0 flex-1 line-clamp-1 text-base font-semibold leading-5 tracking-[-0.02em] text-[#1d3837]"><Link href={`/reports/${report.id}`} onClick={(event) => { if (window.matchMedia("(min-width: 768px)").matches) { event.preventDefault(); setSelectedReport(report); } }} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#4e817d]">{report.title}<span className="sr-only"> — open report details</span></Link></h3>
                    <span aria-label={`Report number ${publicReportHex}`} className="shrink-0 rounded-full bg-[#f1f6f5] px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wide text-[#667c79]">{publicReportHex}</span>
                  </div>
                  <div className="mt-1 flex min-w-0 items-center justify-between gap-2">
                    <p className="min-w-0 truncate text-xs font-medium text-[#506764]">{accountName ? `${report.social_account?.display_name ? `${accountName} · ` : ""}@${report.social_account?.username}` : report.incident_type === "OFFLINE" ? "Offline incident" : `Online · ${report.incident_platform}`}</p>
                    <time dateTime={report.published_at ?? undefined} className="shrink-0 text-[10px] text-[#899c99]">{formatPublishedDate(report.published_at)}</time>
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs leading-5 text-[#667c79]">{report.description}</p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#e8f2f0] pt-3">
                    {Boolean(report.verified_evidence_count) && <Link href={`/reports/${report.id}#evidence`} className="relative z-10 rounded-full bg-[#e8f4f2] px-2.5 py-1 text-[10px] font-semibold text-[#3d6b65] hover:bg-[#dff0ed]">{report.verified_evidence_count} {report.verified_evidence_count === 1 ? "source" : "sources"}</Link>}
                  </div>
                  <div className="relative z-10 mt-auto flex flex-wrap items-center gap-1.5 border-t border-[#e8f2f0] pt-2" aria-label="Report actions">
                    {user ? (
                      <>
                        <button type="button" aria-label="Upvote report" title="Upvote" aria-pressed={report.current_user_vote === 1} disabled={pendingVote === report.id} onClick={() => void handleVote(report, 1)} className={`inline-flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-full border px-2.5 text-xs font-semibold transition disabled:opacity-50 ${report.current_user_vote === 1 ? "border-[#9dc4bf] bg-[#e1f1ef] text-[#1e615b]" : "border-[#dbe7e5] text-[#3e5c59] hover:bg-[#eef5f3]"}`}><FeedActionIcon name="upvote" /><span className="tabular-nums">{report.upvote_count ?? 0}</span></button>
                        <button type="button" aria-label="Downvote report" title="Downvote" aria-pressed={report.current_user_vote === -1} disabled={pendingVote === report.id} onClick={() => void handleVote(report, -1)} className={`inline-flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-full border px-2.5 text-xs font-semibold transition disabled:opacity-50 ${report.current_user_vote === -1 ? "border-rose-200 bg-rose-50 text-rose-700" : "border-[#dbe7e5] text-[#3e5c59] hover:bg-[#eef5f3]"}`}><FeedActionIcon name="downvote" /><span className="tabular-nums">{report.downvote_count ?? 0}</span></button>
                      </>
                    ) : (
                      <>
                        <Link href={`/login?next=${encodeURIComponent("/")}`} aria-label="Sign in to upvote report" title="Upvote" className="inline-flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-full border border-[#dbe7e5] px-2.5 text-xs font-semibold text-[#3e5c59] hover:bg-[#eef5f3]"><FeedActionIcon name="upvote" /><span className="tabular-nums">{report.upvote_count ?? 0}</span></Link>
                        <Link href={`/login?next=${encodeURIComponent("/")}`} aria-label="Sign in to downvote report" title="Downvote" className="inline-flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-full border border-[#dbe7e5] px-2.5 text-xs font-semibold text-[#3e5c59] hover:bg-[#eef5f3]"><FeedActionIcon name="downvote" /><span className="tabular-nums">{report.downvote_count ?? 0}</span></Link>
                      </>
                    )}
                    <Link href={`/reports/${report.id}#comments`} aria-label="Comment on report" title="Comment" className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#dbe7e5] text-[#3e5c59] hover:bg-[#eef5f3]"><FeedActionIcon name="comment" /></Link>
                    <Link href={`/reports/${report.id}#corroborations`} aria-label="Corroborate report" title="Corroborate" className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#dbe7e5] text-[#3e5c59] hover:bg-[#eef5f3]"><FeedActionIcon name="corroborate" /></Link>
                    <button type="button" aria-label="Share report" title={shareFeedback[report.id] || "Share"} onClick={() => void handleShare(report)} className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#dbe7e5] text-[#3e5c59] hover:bg-[#eef5f3]"><FeedActionIcon name="share" /></button>
                    <span className="sr-only" aria-live="polite">{shareFeedback[report.id] || ""}</span>
                  </div>
                  {voteErrors[report.id] && <p role="alert" className="mt-2 text-xs text-rose-700">{voteErrors[report.id]}</p>}
                </article>;
                })}
                </div>
              ) : categoryErrors[category.id] ? (
                <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                  <p>Could not load this category. Please try again.</p>
                  <button type="button" onClick={() => void loadCategoryFeed(category.id, index, count)} className="mt-2 font-semibold underline underline-offset-2">Try again</button>
                </div>
              ) : categoryLoading[category.id] ? (
                <div aria-label={`Loading ${category.name} reports`} className="h-48 animate-pulse rounded-2xl border border-[#dfeae8] bg-white" />
              ) : null}
              {!demoMode && feed.total > feed.reports.length && <p className="px-1 pt-3 text-xs text-[#81918d]">Showing {feed.reports.length} report{feed.reports.length === 1 ? "" : "s"} from this category.</p>}
            </section>
          );
        })}</div>}
      </section>

      {selectedDemo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#162423]/55 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedDemo(null); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="demo-title" className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#816b38]">Fictional sample · not a real report</p>
                <h2 id="demo-title" className="mt-2 text-2xl font-semibold tracking-tight text-[#1d3837]">{selectedDemo.title}</h2>
              </div>
              <button type="button" aria-label="Close sample details" onClick={() => setSelectedDemo(null)} className="rounded-full px-3 py-1 text-xl text-[#5e716f] hover:bg-[#eef5f3]">×</button>
            </div>
            <p className="mt-5 text-sm font-medium text-[#506764]">Subject: {selectedDemo.subject}</p>
            <p className="mt-3 text-sm leading-6 text-[#667c79]">{selectedDemo.description}</p>
            <div className="mt-5 rounded-2xl border border-[#eadfbe] bg-[#faf6ea] p-4 text-xs leading-5 text-[#66582f]">Sample ID: {selectedDemo.id}. This content is only for previewing the feed. It is not stored as a Shabdhan report, does not refer to a real person or organization, and has no verification status.</div>
            <button type="button" onClick={() => setSelectedDemo(null)} className="mt-6 w-full rounded-full bg-[#123d3b] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1e615b]">Close sample</button>
          </section>
        </div>
      )}

      {selectedReport && <ReportPreviewDialog report={selectedReport} onClose={() => setSelectedReport(null)} />}

      <footer className="border-t border-[#e0eae8] bg-white">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-2 text-xs text-[#788279] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:max-w-none lg:px-8 xl:px-10">
          <Link href="/" className="font-semibold"><BrandWordmark /></Link>
          <p>Warn others</p>
        </div>
      </footer>
    </main>
  );
}
