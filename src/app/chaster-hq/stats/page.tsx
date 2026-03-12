import {
  Building2,
  Users,
  MessageSquare,
  Activity,
} from "lucide-react";
import { fetchPlatformStats } from "../queries";

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  if (days < 1) return "Today";
  if (days === 1) return "1 day ago";
  if (days < 30) return `${days} days ago`;
  const months = Math.floor(days / 30);
  return months < 12
    ? `${months} month${months === 1 ? "" : "s"} ago`
    : `${Math.floor(months / 12)} year${Math.floor(months / 12) === 1 ? "" : "s"} ago`;
}

export default async function StatsPage() {
  const stats = await fetchPlatformStats();

  const cards = [
    {
      label: "Total Companies",
      value: stats.totalCompanies,
      icon: Building2,
    },
    {
      label: "Total Users",
      value: stats.totalUsers,
      icon: Users,
    },
    {
      label: "Total Messages",
      value: stats.totalMessages,
      icon: MessageSquare,
    },
  ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">System Stats</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Platform-wide health at a glance.
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 mb-8">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-hq-border bg-hq-surface p-5"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-neutral-500">
                {card.label}
              </p>
              <card.icon className="h-4.5 w-4.5 text-hq-crimson" />
            </div>
            <p className="mt-3 text-3xl font-bold tracking-tight text-white tabular-nums">
              {card.value.toLocaleString()}
            </p>
          </div>
        ))}
      </div>

      {/* Recent activity */}
      <div className="rounded-xl border border-hq-border bg-hq-surface">
        <div className="flex items-center gap-2 border-b border-hq-border px-5 py-4">
          <Activity className="h-4 w-4 text-hq-crimson" />
          <h2 className="text-sm font-semibold text-white">
            Recent Sign-ups
          </h2>
        </div>
        {stats.recentCompanies.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-neutral-500">
            No companies yet.
          </p>
        ) : (
          <ul className="divide-y divide-hq-border">
            {stats.recentCompanies.map((company) => (
              <li
                key={company.id}
                className="flex items-center justify-between px-5 py-3.5"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-hq-crimson-muted/40 text-xs font-bold text-red-400">
                    {company.name.charAt(0).toUpperCase()}
                  </div>
                  <span className="text-sm font-medium text-neutral-200">
                    {company.name}
                  </span>
                </div>
                <span className="text-xs text-neutral-500">
                  {timeAgo(company.created_at)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
