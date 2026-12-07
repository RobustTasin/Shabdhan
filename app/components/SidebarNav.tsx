"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "./AuthProvider";
import UserRoleBadge from "./UserRoleBadge";

const navigation = [
  { name: "Public Feed", href: "/", icon: "◉" },
  { name: "Me", href: "/me", icon: "●" },
  { name: "Reports", href: "/reports", icon: "▤" },
  { name: "Social Accounts", href: "/social-accounts", icon: "◎" },
  { name: "Evidence", href: "/evidence", icon: "◈" },
  { name: "Disputes", href: "/disputes", icon: "⚖" },
  { name: "Notifications", href: "/notifications", icon: "●" },
  { name: "How to save a webpage", href: "/how-to-save-webpage", icon: "↗", mobileOnly: true },
];

type SidebarNavProps = {
  compact?: boolean;
  mobile?: boolean;
  onNavigate?: () => void;
};

export default function SidebarNav({
  compact = false,
  mobile = false,
  onNavigate,
}: SidebarNavProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  return (
    <nav
      className={`flex flex-1 flex-col ${
        compact ? "p-2" : "p-4"
      }`}
    >
      <div className="flex-1 space-y-1">
        {navigation.filter((item) => !item.mobileOnly || mobile).map((item) => {
          const active =
            pathname === item.href ||
            pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              title={compact ? item.name : undefined}
              aria-label={item.name}
              className={`flex items-center rounded-lg transition ${
                compact
                  ? "justify-center px-2 py-3"
                  : "gap-3 px-3 py-2.5"
              } ${
                active
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
              }`}
            >
              <span
                aria-hidden="true"
                className={`flex h-6 w-6 shrink-0 items-center justify-center text-base ${
                  active ? "text-white" : "text-slate-500"
                }`}
              >
                {item.icon}
              </span>

              {!compact && (
                <span className="truncate text-sm font-medium">
                  {item.name}
                </span>
              )}
            </Link>
          );
        })}

        {(user?.role === "MODERATOR" || user?.role === "ADMIN") && <Link href="/dashboard" onClick={onNavigate} title={compact ? "Dashboard" : undefined} aria-label="Dashboard" className={`flex items-center rounded-lg transition ${compact ? "justify-center px-2 py-3" : "gap-3 px-3 py-2.5"} ${pathname === "/dashboard" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"}`}>
          <span aria-hidden="true" className={`flex h-6 w-6 shrink-0 items-center justify-center text-base ${pathname === "/dashboard" ? "text-white" : "text-slate-500"}`}>⌂</span>
          {!compact && <span className="truncate text-sm font-medium">Dashboard</span>}
        </Link>}

        {(user?.role === "MODERATOR" || user?.role === "ADMIN") && <>
          <Link href="/moderation/roadmap" onClick={onNavigate} title={compact ? "Product roadmap" : undefined} aria-label="Product roadmap" className={`flex items-center rounded-lg transition ${compact ? "justify-center px-2 py-3" : "gap-3 px-3 py-2.5"} ${pathname.startsWith("/moderation/roadmap") ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"}`}>
            <span aria-hidden="true" className={`flex h-6 w-6 shrink-0 items-center justify-center text-base ${pathname.startsWith("/moderation/roadmap") ? "text-white" : "text-slate-500"}`}>↗</span>
            {!compact && <span className="truncate text-sm font-medium">Product roadmap</span>}
          </Link>
          <Link href="/moderation/city-safety" onClick={onNavigate} title={compact ? "City safety" : undefined} aria-label="City safety" className={`flex items-center rounded-lg transition ${compact ? "justify-center px-2 py-3" : "gap-3 px-3 py-2.5"} ${pathname.startsWith("/moderation/city-safety") ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"}`}>
            <span aria-hidden="true" className={`flex h-6 w-6 shrink-0 items-center justify-center text-base ${pathname.startsWith("/moderation/city-safety") ? "text-white" : "text-slate-500"}`}>⌖</span>
            {!compact && <span className="truncate text-sm font-medium">City safety</span>}
          </Link>
        </>}

        {(user?.role === "MODERATOR" || user?.role === "ADMIN") && (
          <>
            <Link
              href="/moderation"
              onClick={onNavigate}
              title={compact ? "Moderation" : undefined}
              aria-label="Moderation"
              className={`flex items-center rounded-lg transition ${compact ? "justify-center px-2 py-3" : "gap-3 px-3 py-2.5"} ${pathname === "/moderation" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"}`}
            >
              <span aria-hidden="true" className={`flex h-6 w-6 shrink-0 items-center justify-center text-base ${pathname === "/moderation" ? "text-white" : "text-slate-500"}`}>⚙</span>
              {!compact && <span className="truncate text-sm font-medium">Moderation</span>}
            </Link>
            <Link
              href="/moderation/applications"
              onClick={onNavigate}
              title={compact ? "Membership applications" : undefined}
              aria-label="Membership applications"
              className={`flex items-center rounded-lg transition ${compact ? "justify-center px-2 py-3" : "gap-3 px-3 py-2.5"} ${pathname.startsWith("/moderation/applications") ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"}`}
            >
              <span aria-hidden="true" className={`flex h-6 w-6 shrink-0 items-center justify-center text-base ${pathname.startsWith("/moderation/applications") ? "text-white" : "text-slate-500"}`}>✉</span>
              {!compact && <span className="truncate text-sm font-medium">Membership applications</span>}
            </Link>
            <Link
              href="/moderation/pass-reset-applications"
              onClick={onNavigate}
              title={compact ? "Pass-Res Applications" : undefined}
              aria-label="Pass-Res Applications"
              className={`flex items-center rounded-lg transition ${compact ? "justify-center px-2 py-3" : "gap-3 px-3 py-2.5"} ${pathname.startsWith("/moderation/pass-reset-applications") ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"}`}
            >
              <span aria-hidden="true" className={`flex h-6 w-6 shrink-0 items-center justify-center text-base ${pathname.startsWith("/moderation/pass-reset-applications") ? "text-white" : "text-slate-500"}`}>⌑</span>
              {!compact && <span className="truncate text-sm font-medium">Pass-Res Applications</span>}
            </Link>
          </>
        )}
      </div>

      <div
        className={`mt-4 border-t border-slate-200 pt-4 ${
          compact ? "px-1" : ""
        }`}
      >
        <div
          className={`rounded-xl bg-slate-50 ${
            compact ? "p-2" : "p-3"
          }`}
        >
          {compact ? (
            <>
              <div
                title={user?.username || "User"}
                className="flex h-9 w-full items-center justify-center rounded-lg bg-white text-xs font-semibold text-slate-700"
              >
                {(user?.username || "U").charAt(0).toUpperCase()}
              </div>

              <button
                type="button"
                onClick={logout}
                title="Logout"
                aria-label="Logout"
                className="mt-2 flex h-9 w-full items-center justify-center rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-700 transition hover:bg-slate-100"
              >
                ↪
              </button>
            </>
          ) : (
            <>
              <div className="text-sm font-semibold">
                {user?.username || "User"}
              </div>

              {user?.role && <div className="mt-1"><UserRoleBadge role={user.role} /></div>}

              <button
                type="button"
                onClick={logout}
                className="mt-3 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
              >
                Logout
              </button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
