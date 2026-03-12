"use client";

import { useState } from "react";
import Link from "next/link";
import { Building2, Users, MessageSquare, Ban, CheckCircle2 } from "lucide-react";
import { toggleCompanyActive } from "../actions";

interface CompanyRow {
  id: string;
  name: string;
  is_active: boolean;
  created_at: string;
  staff_count: number;
  message_count: number;
}

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  if (days < 1) return "Today";
  if (days === 1) return "1 day ago";
  if (days < 30) return `${days} days ago`;
  const months = Math.floor(days / 30);
  if (months === 1) return "1 month ago";
  if (months < 12) return `${months} months ago`;
  const years = Math.floor(months / 12);
  return years === 1 ? "1 year ago" : `${years} years ago`;
}

export default function CompaniesTable({
  companies,
}: {
  companies: CompanyRow[];
}) {
  const [loading, setLoading] = useState<string | null>(null);

  async function handleToggle(companyId: string, currentActive: boolean) {
    setLoading(companyId);
    await toggleCompanyActive(companyId, !currentActive);
    setLoading(null);
  }

  if (companies.length === 0) {
    return (
      <div className="rounded-xl border border-hq-border bg-hq-surface p-12 text-center">
        <Building2 className="mx-auto h-10 w-10 text-neutral-600" />
        <p className="mt-3 text-sm text-neutral-500">No companies found.</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-hq-border bg-hq-surface">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-hq-border text-left">
            <th className="px-5 py-3.5 font-medium text-neutral-400">
              Company
            </th>
            <th className="px-5 py-3.5 font-medium text-neutral-400">
              Status
            </th>
            <th className="px-5 py-3.5 font-medium text-neutral-400 text-right">
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5" /> Staff
              </span>
            </th>
            <th className="px-5 py-3.5 font-medium text-neutral-400 text-right">
              <span className="inline-flex items-center gap-1.5">
                <MessageSquare className="h-3.5 w-3.5" /> Messages
              </span>
            </th>
            <th className="px-5 py-3.5 font-medium text-neutral-400">
              Created
            </th>
            <th className="px-5 py-3.5 font-medium text-neutral-400 text-right">
              Action
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-hq-border">
          {companies.map((company) => (
            <tr
              key={company.id}
              className="transition-colors hover:bg-white/[0.02]"
            >
              <td className="px-5 py-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-hq-crimson-muted/40 text-xs font-bold text-red-400">
                    {company.name.charAt(0).toUpperCase()}
                  </div>
                  <Link href={`/chaster-hq/companies/${company.id}`} className="font-medium text-white hover:text-hq-crimson transition-colors">{company.name}</Link>
                </div>
              </td>
              <td className="px-5 py-4">
                {company.is_active !== false ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-950/50 px-2.5 py-1 text-xs font-medium text-emerald-400 ring-1 ring-emerald-800/50">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    Active
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-red-950/50 px-2.5 py-1 text-xs font-medium text-red-400 ring-1 ring-red-800/50">
                    <span className="h-1.5 w-1.5 rounded-full bg-red-400" />
                    Suspended
                  </span>
                )}
              </td>
              <td className="px-5 py-4 text-right text-neutral-300 tabular-nums">
                {company.staff_count}
              </td>
              <td className="px-5 py-4 text-right text-neutral-300 tabular-nums">
                {company.message_count.toLocaleString()}
              </td>
              <td className="px-5 py-4 text-neutral-500">
                {timeAgo(company.created_at)}
              </td>
              <td className="px-5 py-4 text-right">
                <button
                  onClick={() =>
                    handleToggle(company.id, company.is_active !== false)
                  }
                  disabled={loading === company.id}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
                    company.is_active !== false
                      ? "bg-red-950/50 text-red-400 hover:bg-red-950/80 ring-1 ring-red-900/50"
                      : "bg-emerald-950/50 text-emerald-400 hover:bg-emerald-950/80 ring-1 ring-emerald-900/50"
                  }`}
                >
                  {loading === company.id ? (
                    "..."
                  ) : company.is_active !== false ? (
                    <>
                      <Ban className="h-3 w-3" /> Suspend
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-3 w-3" /> Reactivate
                    </>
                  )}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
