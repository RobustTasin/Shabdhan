import type { UserRole } from "../lib/auth";

const roleLabels: Record<UserRole, string> = {
  USER: "User",
  MODERATOR: "Moderator",
  ADMIN: "Admin",
  SUPER_USER: "Super User",
};

const roleStyles: Record<UserRole, string> = {
  USER: "border-slate-200 bg-slate-100 text-slate-700",
  MODERATOR: "border-teal-200 bg-teal-50 text-teal-800",
  ADMIN: "border-rose-200 bg-rose-50 text-rose-800",
  SUPER_USER: "border-violet-200 bg-violet-50 text-violet-800",
};

export default function UserRoleBadge({ role, className = "" }: { role: UserRole; className?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-1 text-xs font-semibold leading-none ${roleStyles[role]} ${className}`}>
      {roleLabels[role]}
    </span>
  );
}
