"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Eye } from "lucide-react";
import Link from "next/link";

interface ConvRow {
  id: string;
  company_id: string;
  customer_name: string;
  customer_email: string;
  status: string;
  priority: string;
  updated_at: string;
  companies?: { name: string } | null;
}

export default function GlobalConversationsTable({ conversations, initialSearch }: { conversations: ConvRow[]; initialSearch: string }) {
  const [search, setSearch] = useState(initialSearch);
  const router = useRouter();

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    router.push(`/chaster-hq/conversations?q=${encodeURIComponent(search)}`);
  }

  return (
    <>
      <form onSubmit={handleSearch} className="mb-4">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-600" />
          <input type="text" placeholder="Search by customer name or email..."
            value={search} onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-hq-border bg-hq-surface py-2.5 pl-10 pr-3 text-sm text-neutral-200 placeholder:text-neutral-600 focus:border-hq-crimson focus:outline-none focus:ring-1 focus:ring-hq-crimson"
          />
        </div>
      </form>

      <div className="overflow-hidden rounded-xl border border-hq-border bg-hq-surface">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-hq-border text-left">
              <th className="px-5 py-3 font-medium text-neutral-400">Customer</th>
              <th className="px-5 py-3 font-medium text-neutral-400">Company</th>
              <th className="px-5 py-3 font-medium text-neutral-400">Status</th>
              <th className="px-5 py-3 font-medium text-neutral-400">Priority</th>
              <th className="px-5 py-3 font-medium text-neutral-400">Last Updated</th>
              <th className="px-5 py-3 font-medium text-neutral-400"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hq-border">
            {conversations.length === 0 && (
              <tr><td colSpan={6} className="px-5 py-10 text-center text-neutral-500">No conversations found.</td></tr>
            )}
            {conversations.map((c) => (
              <tr key={c.id} className="hover:bg-white/[0.02]">
                <td className="px-5 py-3">
                  <p className="text-neutral-200 font-medium">{c.customer_name}</p>
                  <p className="text-xs text-neutral-500">{c.customer_email}</p>
                </td>
                <td className="px-5 py-3 text-neutral-400">{c.companies?.name || "—"}</td>
                <td className="px-5 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${c.status === "open" ? "bg-emerald-950/50 text-emerald-400" : "bg-neutral-800 text-neutral-400"}`}>{c.status}</span>
                </td>
                <td className="px-5 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    c.priority === "urgent" ? "bg-red-950/50 text-red-400" : c.priority === "high" ? "bg-amber-950/50 text-amber-400" : "bg-neutral-800 text-neutral-400"
                  }`}>{c.priority || "normal"}</span>
                </td>
                <td className="px-5 py-3 text-xs text-neutral-500">{new Date(c.updated_at).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</td>
                <td className="px-5 py-3 text-right">
                  <Link href={`/chaster-hq/conversations/${c.id}`} className="inline-flex items-center gap-1 text-xs text-hq-crimson hover:underline">
                    <Eye className="h-3 w-3" /> Read
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="border-t border-hq-border px-5 py-2.5 text-xs text-neutral-600">{conversations.length} conversations</div>
      </div>
    </>
  );
}
