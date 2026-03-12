"use client";

import { useEffect, useState } from "react";
import {
  Users,
  MessageSquare,
  CheckCircle2,
  MessagesSquare,
  Loader2,
  TrendingUp,
  Clock,
  UserCheck,
  AlertCircle,
  Star,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/supabase/types";
import ActivityFeed from "./activity-feed";

interface Stats {
  totalStaff: number;
  openConversations: number;
  closedConversations: number;
  totalMessages: number;
  avgResponseTimeMin: number | null;
  unassignedConversations: number;
  urgentConversations: number;
  todayMessages: number;
  csatAvg: number | null;
  csatCount: number;
}

interface RecentConversation {
  id: string;
  customer_name: string;
  customer_email: string;
  status: string;
  priority: string;
  updated_at: string;
}

export default function AnalyticsPanel({ profile }: { profile: Profile }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [recent, setRecent] = useState<RecentConversation[]>([]);
  const [topStaff, setTopStaff] = useState<
    { name: string; count: number }[]
  >([]);

  useEffect(() => {
    const supabase = createClient();
    const companyId = profile.company_id;

    async function fetchStats() {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const [staffRes, openRes, closedRes, messagesRes, todayMsgRes, unassignedRes, urgentRes, csatRes] =
        await Promise.all([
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
          supabase
            .from("messages")
            .select("id", { count: "exact", head: true })
            .gte("created_at", today.toISOString()),
          supabase
            .from("conversations")
            .select("id", { count: "exact", head: true })
            .eq("company_id", companyId)
            .eq("status", "open")
            .is("assigned_to", null),
          supabase
            .from("conversations")
            .select("id", { count: "exact", head: true })
            .eq("company_id", companyId)
            .eq("status", "open")
            .eq("priority", "urgent"),
          supabase
            .from("csat_ratings")
            .select("rating")
            .eq("company_id", companyId),
        ]);

      const csatRatings = csatRes.data || [];
      const csatAvg =
        csatRatings.length > 0
          ? csatRatings.reduce((sum, r) => sum + r.rating, 0) / csatRatings.length
          : null;

      setStats({
        totalStaff: staffRes.count ?? 0,
        openConversations: openRes.count ?? 0,
        closedConversations: closedRes.count ?? 0,
        totalMessages: messagesRes.count ?? 0,
        avgResponseTimeMin: null,
        unassignedConversations: unassignedRes.count ?? 0,
        urgentConversations: urgentRes.count ?? 0,
        todayMessages: todayMsgRes.count ?? 0,
        csatAvg,
        csatCount: csatRatings.length,
      });

      // Recent conversations
      const { data: recentData } = await supabase
        .from("conversations")
        .select("id, customer_name, customer_email, status, priority, updated_at")
        .eq("company_id", companyId)
        .order("updated_at", { ascending: false })
        .limit(8);
      setRecent((recentData as RecentConversation[]) ?? []);

      // Top staff by assigned conversations
      const { data: convData } = await supabase
        .from("conversations")
        .select("assigned_to")
        .eq("company_id", companyId)
        .not("assigned_to", "is", null);

      if (convData) {
        const counts: Record<string, number> = {};
        convData.forEach((c) => {
          if (c.assigned_to) counts[c.assigned_to] = (counts[c.assigned_to] || 0) + 1;
        });

        const staffIds = Object.keys(counts);
        if (staffIds.length > 0) {
          const { data: staffProfiles } = await supabase
            .from("profiles")
            .select("id, full_name")
            .in("id", staffIds);

          const ranked = (staffProfiles ?? [])
            .map((s) => ({ name: s.full_name, count: counts[s.id] || 0 }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 5);
          setTopStaff(ranked);
        }
      }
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
        {
          label: "Today's Messages",
          value: stats.todayMessages,
          icon: TrendingUp,
          color: "text-cyan-600 bg-cyan-50",
        },
        {
          label: "Unassigned",
          value: stats.unassignedConversations,
          icon: UserCheck,
          color: "text-amber-600 bg-amber-50",
        },
        {
          label: "Urgent",
          value: stats.urgentConversations,
          icon: AlertCircle,
          color: "text-red-600 bg-red-50",
        },
        {
          label: "CSAT Score",
          value: stats.csatAvg !== null ? `${stats.csatAvg.toFixed(1)}/5` : "N/A",
          icon: Star,
          color: "text-amber-600 bg-amber-50",
          subtitle: `${stats.csatCount} ratings`,
        },
      ]
    : [];

  const priorityColors: Record<string, string> = {
    urgent: "bg-red-50 text-red-700",
    high: "bg-amber-50 text-amber-700",
    normal: "bg-blue-50 text-blue-700",
    low: "bg-slate-100 text-slate-600",
  };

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
        <>
          {/* Stat cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
            {cards.map(({ label, value, icon: Icon, color, subtitle }) => (
              <div
                key={label}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-500">
                      {label}
                    </p>
                    <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
                      {typeof value === "number" ? value.toLocaleString() : value}
                    </p>
                    {subtitle && (
                      <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>
                    )}
                  </div>
                  <div className={`rounded-lg p-2.5 ${color}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Recent Conversations */}
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-4">
                <Clock className="h-4 w-4 text-slate-400" />
                <h2 className="font-semibold text-slate-900">
                  Recent Activity
                </h2>
              </div>
              <div className="divide-y divide-slate-100">
                {recent.length === 0 ? (
                  <p className="px-5 py-8 text-center text-sm text-slate-400">
                    No conversations yet.
                  </p>
                ) : (
                  recent.map((conv) => (
                    <div
                      key={conv.id}
                      className="flex items-center justify-between px-5 py-3"
                    >
                      <div>
                        <p className="text-sm font-medium text-slate-900">
                          {conv.customer_name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {conv.customer_email}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-medium ${
                            priorityColors[conv.priority] || priorityColors.normal
                          }`}
                        >
                          {conv.priority || "normal"}
                        </span>
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-medium ${
                            conv.status === "open"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {conv.status}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Top Staff */}
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-4">
                <Users className="h-4 w-4 text-slate-400" />
                <h2 className="font-semibold text-slate-900">
                  Top Agents by Assignments
                </h2>
              </div>
              <div className="divide-y divide-slate-100">
                {topStaff.length === 0 ? (
                  <p className="px-5 py-8 text-center text-sm text-slate-400">
                    No assignment data yet.
                  </p>
                ) : (
                  topStaff.map((s, i) => (
                    <div
                      key={s.name}
                      className="flex items-center justify-between px-5 py-3"
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-50 text-xs font-bold text-indigo-600">
                          {i + 1}
                        </span>
                        <span className="text-sm font-medium text-slate-900">
                          {s.name}
                        </span>
                      </div>
                      <span className="text-sm text-slate-500">
                        {s.count} assigned
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Live Activity Feed */}
          <div className="mt-6">
            <ActivityFeed companyId={profile.company_id} />
          </div>
        </>
      )}
    </div>
  );
}
