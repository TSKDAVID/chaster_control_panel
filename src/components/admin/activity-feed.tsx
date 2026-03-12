"use client";

import { useEffect, useState } from "react";
import {
  MessageSquare,
  UserPlus,
  CheckCircle2,
  AlertTriangle,
  Tag,
  Star,
  Clock,
  Zap,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface FeedItem {
  id: string;
  actor_name: string;
  event_type: string;
  description: string;
  entity_type: string | null;
  created_at: string;
}

const EVENT_CONFIG: Record<
  string,
  { icon: typeof MessageSquare; color: string; bg: string }
> = {
  new_conversation: {
    icon: MessageSquare,
    color: "text-blue-600",
    bg: "bg-blue-50",
  },
  message_sent: {
    icon: MessageSquare,
    color: "text-indigo-600",
    bg: "bg-indigo-50",
  },
  conversation_closed: {
    icon: CheckCircle2,
    color: "text-emerald-600",
    bg: "bg-emerald-50",
  },
  conversation_reopened: {
    icon: Clock,
    color: "text-amber-600",
    bg: "bg-amber-50",
  },
  staff_joined: {
    icon: UserPlus,
    color: "text-violet-600",
    bg: "bg-violet-50",
  },
  priority_changed: {
    icon: AlertTriangle,
    color: "text-red-600",
    bg: "bg-red-50",
  },
  tag_added: { icon: Tag, color: "text-pink-600", bg: "bg-pink-50" },
  csat_received: { icon: Star, color: "text-amber-500", bg: "bg-amber-50" },
  default: { icon: Zap, color: "text-slate-600", bg: "bg-slate-100" },
};

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const secs = Math.floor(diff / 1000);
  if (secs < 60) return "just now";
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export default function ActivityFeed({ companyId }: { companyId: string }) {
  const [items, setItems] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from("activity_feed")
        .select("*")
        .eq("company_id", companyId)
        .order("created_at", { ascending: false })
        .limit(25);
      setItems(data || []);
      setLoading(false);
    }
    load();

    // Subscribe to new events
    const channel = supabase
      .channel("activity-feed")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "activity_feed",
          filter: `company_id=eq.${companyId}`,
        },
        (payload) => {
          setItems((prev) => [payload.new as FeedItem, ...prev].slice(0, 25));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [companyId]);

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
        <p className="text-sm text-slate-400">Loading activity...</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-4">
        <Zap className="h-4 w-4 text-slate-400" />
        <h2 className="font-semibold text-slate-900">Live Activity</h2>
        <span className="relative ml-1 flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
        </span>
      </div>

      <div className="max-h-[400px] overflow-y-auto divide-y divide-slate-50">
        {items.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-400">
            No activity yet. Events will appear here in real-time.
          </p>
        ) : (
          items.map((item) => {
            const config =
              EVENT_CONFIG[item.event_type] || EVENT_CONFIG.default;
            const Icon = config.icon;
            return (
              <div
                key={item.id}
                className="flex items-start gap-3 px-5 py-3 hover:bg-slate-50/50 transition-colors"
              >
                <div
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${config.bg}`}
                >
                  <Icon className={`h-3.5 w-3.5 ${config.color}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-slate-700">
                    <span className="font-medium text-slate-900">
                      {item.actor_name}
                    </span>{" "}
                    {item.description}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    {timeAgo(item.created_at)}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
