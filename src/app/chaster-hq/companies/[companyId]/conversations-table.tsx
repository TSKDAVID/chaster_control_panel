"use client";

import Link from "next/link";
import type { Conversation } from "@/lib/supabase/types";

export default function CompanyConversations({ conversations, companyId }: { conversations: Conversation[]; companyId: string }) {
  if (conversations.length === 0) {
    return <p className="text-sm text-neutral-500">No conversations.</p>;
  }

  return (
    <div className="overflow-hidden rounded-xl border border-hq-border bg-hq-surface">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-hq-border text-left">
            <th className="px-5 py-3 font-medium text-neutral-400">Customer</th>
            <th className="px-5 py-3 font-medium text-neutral-400">Email</th>
            <th className="px-5 py-3 font-medium text-neutral-400">Status</th>
            <th className="px-5 py-3 font-medium text-neutral-400">Priority</th>
            <th className="px-5 py-3 font-medium text-neutral-400">Last Updated</th>
            <th className="px-5 py-3 font-medium text-neutral-400"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-hq-border">
          {conversations.map((c) => (
            <tr key={c.id} className="hover:bg-white/[0.02]">
              <td className="px-5 py-3 text-neutral-200 font-medium">{c.customer_name}</td>
              <td className="px-5 py-3 text-neutral-400">{c.customer_email}</td>
              <td className="px-5 py-3">
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${c.status === "open" ? "bg-emerald-950/50 text-emerald-400" : "bg-neutral-800 text-neutral-400"}`}>
                  {c.status}
                </span>
              </td>
              <td className="px-5 py-3">
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                  c.priority === "urgent" ? "bg-red-950/50 text-red-400" :
                  c.priority === "high" ? "bg-amber-950/50 text-amber-400" :
                  "bg-neutral-800 text-neutral-400"
                }`}>
                  {c.priority || "normal"}
                </span>
              </td>
              <td className="px-5 py-3 text-neutral-500 text-xs">
                {new Date(c.updated_at).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
              </td>
              <td className="px-5 py-3 text-right">
                <Link href={`/chaster-hq/companies/${companyId}/conversations/${c.id}`} className="text-xs text-hq-crimson hover:underline">
                  Read
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
