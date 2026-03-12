"use client";

import { useEffect, useState } from "react";
import {
  Users,
  MessageSquare,
  CheckCircle2,
  MessagesSquare,
  Loader2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/supabase/types";

interface Stats {
  totalStaff: number;
  openConversations: number;
  closedConversations: number;
  totalMessages: number;
}

export default function OverviewPanel({ profile }: { profile: Profile }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const supabase = createClient();

  useEffect(() => {
    async function fetchStats() {
      const companyId = profile.company_id;

      const [staffRes, openRes, closedRes, messagesRes] = await Promise.all([
        supabase
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .eq("company_id", companyId),
        supabase
          .from("conversations")
          .select("id", { count: "exact", head: true })
          .eq("company_id", companyId)
          .eq("status", "open"),
        supabase
          .from("conversations")
          .select("id", { count: "exact", head: true })
          .eq("company_id", companyId)
          .eq("status", "closed"),
        supabase
          .from("messages")
          .select("id", { count: "exact", head: true }),
      ]);

      setStats({
        totalStaff: staffRes.count ?? 0,
        openConversations: openRes.count ?? 0,
        closedConversations: closedRes.count ?? 0,
        totalMessages: messagesRes.count ?? 0,
      });
    }
    fetchStats();
  }, [profile.company_id]);

  const cards = stats
    ? [
        {
          label: "Total Staff",
          value: stats.totalStaff,
          icon: Users,
          color: "text-blue-600 bg-blue-50",
        },
        {
          label: "Open Conversations",
          value: stats.openConversations,
          icon: MessageSquare,
          color: "text-emerald-600 bg-emerald-50",
        },
        {
          label: "Closed Conversations",
          value: stats.closedConversations,
          icon: CheckCircle2,
          color: "text-slate-600 bg-slate-100",
        },
        {
          label: "Total Messages",
          value: stats.totalMessages,
          icon: MessagesSquare,
          color: "text-violet-600 bg-violet-50",
        },
      ]
    : [];

  return (
    <div className="mx-auto max-w-7xl px-6 py-8 lg:px-8">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Welcome back, {(profile.full_name ?? "").split(" ")[0] || "Admin"}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Here&apos;s an overview of your workspace.
        </p>
      </div>

      {!stats ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map(({ label, value, icon: Icon, color }) => (
            <div
              key={label}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">{label}</p>
                  <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
                    {value}
                  </p>
                </div>
                <div className={`rounded-lg p-2.5 ${color}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
