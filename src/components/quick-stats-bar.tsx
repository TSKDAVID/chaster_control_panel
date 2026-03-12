"use client";

import { useEffect, useState } from "react";
import { MessageSquare, Clock, AlertTriangle, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface QuickStats {
  openConversations: number;
  unassigned: number;
  urgent: number;
  onlineStaff: number;
}

export default function QuickStatsBar({
  companyId,
  onlineStaff,
}: {
  companyId: string;
  onlineStaff: number;
}) {
  const [stats, setStats] = useState<QuickStats | null>(null);
  const supabase = createClient();

  useEffect(() => {
    async function load() {
      const [openRes, unassignedRes, urgentRes] = await Promise.all([
        supabase
          .from("conversations")
          .select("id", { count: "exact", head: true })
          .eq("company_id", companyId)
          .eq("status", "open"),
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
      ]);

      setStats({
        openConversations: openRes.count ?? 0,
        unassigned: unassignedRes.count ?? 0,
        urgent: urgentRes.count ?? 0,
        onlineStaff,
      });
    }
    load();

    const interval = setInterval(load, 30_000);
    return () => clearInterval(interval);
  }, [companyId, onlineStaff]);

  if (!stats) return null;

  const items = [
    {
      icon: MessageSquare,
      value: stats.openConversations,
      label: "Open",
      color: "text-blue-600",
    },
    {
      icon: Clock,
      value: stats.unassigned,
      label: "Unassigned",
      color: stats.unassigned > 0 ? "text-amber-600" : "text-slate-400",
    },
    {
      icon: AlertTriangle,
      value: stats.urgent,
      label: "Urgent",
      color: stats.urgent > 0 ? "text-red-600" : "text-slate-400",
    },
    {
      icon: Users,
      value: onlineStaff,
      label: "Online",
      color: "text-emerald-600",
    },
  ];

  return (
    <div className="flex items-center gap-5 border-b border-slate-200 bg-white px-6 py-2">
      {items.map(({ icon: Icon, value, label, color }) => (
        <div key={label} className="flex items-center gap-1.5">
          <Icon className={`h-3.5 w-3.5 ${color}`} />
          <span className="text-xs font-semibold text-slate-900">{value}</span>
          <span className="text-xs text-slate-400">{label}</span>
        </div>
      ))}

      <div className="ml-auto flex items-center gap-1.5 text-xs text-slate-400">
        <kbd className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
          Ctrl+K
        </kbd>
        <span>Quick Search</span>
      </div>
    </div>
  );
}
