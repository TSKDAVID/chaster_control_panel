"use client";

import { useState } from "react";
import { Download, FileSpreadsheet, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/supabase/types";

type ExportType = "conversations" | "customers" | "messages" | "csat";

const EXPORTS: {
  id: ExportType;
  label: string;
  description: string;
}[] = [
  {
    id: "conversations",
    label: "Conversations",
    description: "All conversations with status, priority, assignment, and timestamps",
  },
  {
    id: "customers",
    label: "Customers",
    description: "Widget customers with location, device info, and visit counts",
  },
  {
    id: "messages",
    label: "Messages",
    description: "All messages across conversations with sender info",
  },
  {
    id: "csat",
    label: "CSAT Ratings",
    description: "Customer satisfaction ratings and feedback",
  },
];

export default function DataExport({ profile }: { profile: Profile }) {
  const [exporting, setExporting] = useState<ExportType | null>(null);
  const supabase = createClient();

  function downloadCSV(filename: string, headers: string[], rows: string[][]) {
    const csv = [
      headers.join(","),
      ...rows.map((r) => r.map((v) => `"${(v ?? "").replace(/"/g, '""')}"`).join(",")),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${filename}-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleExport(type: ExportType) {
    setExporting(type);
    const companyId = profile.company_id;

    if (type === "conversations") {
      const { data } = await supabase
        .from("conversations")
        .select(
          "*, assigned_profile:profiles!conversations_assigned_to_fkey(full_name)"
        )
        .eq("company_id", companyId)
        .order("created_at", { ascending: false });

      if (data) {
        downloadCSV(
          "conversations",
          ["ID", "Customer", "Email", "Status", "Priority", "Assigned To", "Created", "Updated"],
          data.map((c: Record<string, unknown>) => [
            String(c.id),
            String(c.customer_name),
            String(c.customer_email),
            String(c.status),
            String(c.priority ?? "normal"),
            String((c.assigned_profile as Record<string, string> | null)?.full_name ?? "Unassigned"),
            new Date(c.created_at as string).toISOString(),
            new Date(c.updated_at as string).toISOString(),
          ])
        );
      }
    }

    if (type === "customers") {
      const { data } = await supabase
        .from("widget_customers")
        .select("*")
        .eq("company_id", companyId)
        .order("created_at", { ascending: false });

      if (data) {
        downloadCSV(
          "customers",
          ["ID", "Name", "Email", "Country", "City", "Browser", "OS", "Device", "Visits", "Last Seen", "First Seen"],
          data.map((c) => [
            c.id,
            c.name,
            c.email,
            c.country ?? "",
            c.city ?? "",
            c.browser ?? "",
            c.os ?? "",
            c.device ?? "",
            String(c.visit_count ?? 0),
            c.last_seen_at ? new Date(c.last_seen_at).toISOString() : "",
            new Date(c.created_at).toISOString(),
          ])
        );
      }
    }

    if (type === "messages") {
      // Get conversations for this company first
      const { data: convs } = await supabase
        .from("conversations")
        .select("id, customer_name")
        .eq("company_id", companyId);

      if (convs && convs.length > 0) {
        const convIds = convs.map((c) => c.id);
        const convMap = new Map(convs.map((c) => [c.id, c.customer_name]));

        const { data: messages } = await supabase
          .from("messages")
          .select("*")
          .in("conversation_id", convIds)
          .order("created_at", { ascending: true });

        if (messages) {
          downloadCSV(
            "messages",
            ["Conversation", "Customer", "Sender Type", "Content", "Timestamp"],
            messages.map((m) => [
              m.conversation_id,
              convMap.get(m.conversation_id) ?? "",
              m.sender_type,
              m.content,
              new Date(m.created_at).toISOString(),
            ])
          );
        }
      }
    }

    if (type === "csat") {
      const { data } = await supabase
        .from("csat_ratings")
        .select("*, conversation:conversations(customer_name, customer_email)")
        .eq("company_id", companyId)
        .order("created_at", { ascending: false });

      if (data) {
        downloadCSV(
          "csat-ratings",
          ["Rating", "Feedback", "Customer", "Email", "Date"],
          data.map((r: Record<string, unknown>) => {
            const conv = r.conversation as Record<string, string> | null;
            return [
              String(r.rating),
              String(r.feedback ?? ""),
              conv?.customer_name ?? "",
              conv?.customer_email ?? "",
              new Date(r.created_at as string).toISOString(),
            ];
          })
        );
      }
    }

    setExporting(null);
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center gap-3 border-b border-slate-200 px-6 py-4">
        <FileSpreadsheet className="h-5 w-5 text-slate-400" />
        <div>
          <h2 className="font-semibold text-slate-900">Data Export</h2>
          <p className="text-xs text-slate-500">
            Download your data as CSV files
          </p>
        </div>
      </div>

      <div className="px-6 py-5 space-y-3">
        {EXPORTS.map(({ id, label, description }) => (
          <div
            key={id}
            className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3"
          >
            <div>
              <p className="text-sm font-medium text-slate-900">{label}</p>
              <p className="text-xs text-slate-500">{description}</p>
            </div>
            <button
              onClick={() => handleExport(id)}
              disabled={exporting === id}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors"
            >
              {exporting === id ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              {exporting === id ? "Exporting..." : "Download"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
