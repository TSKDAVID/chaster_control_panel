"use client";

import { useEffect, useState } from "react";
import {
  Loader2,
  Search,
  Filter,
  CheckSquare,
  Square,
  X,
  Download,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Conversation, Profile } from "@/lib/supabase/types";

interface ConversationWithAssignee extends Conversation {
  assigned_profile?: { full_name: string } | null;
}

const priorityColors: Record<string, string> = {
  urgent: "bg-red-50 text-red-700",
  high: "bg-amber-50 text-amber-700",
  normal: "bg-blue-50 text-blue-700",
  low: "bg-slate-100 text-slate-600",
};

export default function ConversationsPanel({
  profile,
  onViewConversation,
}: {
  profile: Profile;
  onViewConversation: (id: string) => void;
}) {
  const [conversations, setConversations] = useState<
    ConversationWithAssignee[]
  >([]);
  const [staff, setStaff] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "open" | "closed">(
    "all"
  );
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkAction, setBulkAction] = useState(false);
  const supabase = createClient();

  async function fetchData() {
    const [convRes, staffRes] = await Promise.all([
      supabase
        .from("conversations")
        .select(
          "*, assigned_profile:profiles!conversations_assigned_to_fkey(full_name)"
        )
        .eq("company_id", profile.company_id)
        .order("updated_at", { ascending: false }),
      supabase
        .from("profiles")
        .select("id, full_name, role")
        .eq("company_id", profile.company_id)
        .in("role", ["admin", "staff"]),
    ]);
    setConversations((convRes.data as ConversationWithAssignee[]) ?? []);
    setStaff(staffRes.data as Profile[] ?? []);
    setLoading(false);
  }

  useEffect(() => {
    fetchData();
  }, [profile.company_id]);

  const filtered = conversations.filter((conv) => {
    const matchesSearch =
      !search ||
      conv.customer_name.toLowerCase().includes(search.toLowerCase()) ||
      conv.customer_email.toLowerCase().includes(search.toLowerCase());
    const matchesStatus =
      statusFilter === "all" || conv.status === statusFilter;
    const matchesPriority =
      priorityFilter === "all" ||
      (conv.priority || "normal") === priorityFilter;
    return matchesSearch && matchesStatus && matchesPriority;
  });

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleSelectAll() {
    if (selected.size === filtered.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filtered.map((c) => c.id)));
    }
  }

  async function bulkAssign(staffId: string | null) {
    const ids = Array.from(selected);
    for (const id of ids) {
      await supabase
        .from("conversations")
        .update({ assigned_to: staffId })
        .eq("id", id);
    }
    setSelected(new Set());
    setBulkAction(false);
    fetchData();
  }

  async function bulkChangeStatus(status: "open" | "closed") {
    const ids = Array.from(selected);
    for (const id of ids) {
      await supabase
        .from("conversations")
        .update({ status, updated_at: new Date().toISOString() })
        .eq("id", id);
    }
    setSelected(new Set());
    setBulkAction(false);
    fetchData();
  }

  async function bulkChangePriority(priority: string) {
    const ids = Array.from(selected);
    for (const id of ids) {
      await supabase
        .from("conversations")
        .update({ priority })
        .eq("id", id);
    }
    setSelected(new Set());
    setBulkAction(false);
    fetchData();
  }

  async function inlineAssign(convId: string, staffId: string) {
    await supabase
      .from("conversations")
      .update({ assigned_to: staffId || null })
      .eq("id", convId);
    fetchData();
  }

  async function inlineChangePriority(convId: string, priority: string) {
    await supabase
      .from("conversations")
      .update({ priority })
      .eq("id", convId);
    fetchData();
  }

  function exportCSV() {
    const rows = [
      ["Customer", "Email", "Status", "Priority", "Assigned To", "Created", "Updated"],
      ...filtered.map((c) => [
        c.customer_name,
        c.customer_email,
        c.status,
        c.priority || "normal",
        c.assigned_profile?.full_name ?? "Unassigned",
        new Date(c.created_at).toISOString(),
        new Date(c.updated_at).toISOString(),
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${v}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `conversations-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-7xl px-6 py-8 lg:px-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            All Conversations
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            View, manage, and assign support conversations.
          </p>
        </div>
        <button
          onClick={exportCSV}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      </div>

      {/* Search + Filters */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-slate-400" />
          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as "all" | "open" | "closed")
            }
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="all">All Status</option>
            <option value="open">Open</option>
            <option value="closed">Closed</option>
          </select>
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="all">All Priority</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="normal">Normal</option>
            <option value="low">Low</option>
          </select>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selected.size > 0 && (
        <div className="mb-4 flex items-center gap-3 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2.5">
          <span className="text-sm font-medium text-indigo-900">
            {selected.size} selected
          </span>
          <div className="h-4 w-px bg-indigo-200" />

          {/* Bulk Assign */}
          <select
            defaultValue=""
            onChange={(e) => {
              if (e.target.value === "__unassign__") bulkAssign(null);
              else if (e.target.value) bulkAssign(e.target.value);
            }}
            className="rounded border border-indigo-200 bg-white px-2 py-1 text-xs text-slate-700"
          >
            <option value="" disabled>
              Assign to...
            </option>
            <option value="__unassign__">Unassign</option>
            {staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.full_name}
              </option>
            ))}
          </select>

          {/* Bulk Status */}
          <select
            defaultValue=""
            onChange={(e) => {
              if (e.target.value)
                bulkChangeStatus(e.target.value as "open" | "closed");
            }}
            className="rounded border border-indigo-200 bg-white px-2 py-1 text-xs text-slate-700"
          >
            <option value="" disabled>
              Set status...
            </option>
            <option value="open">Open</option>
            <option value="closed">Closed</option>
          </select>

          {/* Bulk Priority */}
          <select
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) bulkChangePriority(e.target.value);
            }}
            className="rounded border border-indigo-200 bg-white px-2 py-1 text-xs text-slate-700"
          >
            <option value="" disabled>
              Set priority...
            </option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="normal">Normal</option>
            <option value="low">Low</option>
          </select>

          <button
            onClick={() => setSelected(new Set())}
            className="ml-auto text-indigo-600 hover:text-indigo-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="px-3 py-3 w-10">
                  <button onClick={toggleSelectAll}>
                    {selected.size === filtered.length && filtered.length > 0 ? (
                      <CheckSquare className="h-4 w-4 text-indigo-600" />
                    ) : (
                      <Square className="h-4 w-4 text-slate-400" />
                    )}
                  </button>
                </th>
                <th className="px-3 py-3 font-medium text-slate-600">
                  Customer
                </th>
                <th className="px-3 py-3 font-medium text-slate-600">
                  Status
                </th>
                <th className="px-3 py-3 font-medium text-slate-600">
                  Priority
                </th>
                <th className="px-3 py-3 font-medium text-slate-600">
                  Assigned To
                </th>
                <th className="px-3 py-3 font-medium text-slate-600">
                  Updated
                </th>
                <th className="px-3 py-3 font-medium text-slate-600"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-10 text-center text-slate-400"
                  >
                    {search ||
                    statusFilter !== "all" ||
                    priorityFilter !== "all"
                      ? "No conversations match your filters."
                      : "No conversations yet."}
                  </td>
                </tr>
              )}
              {filtered.map((conv) => (
                <tr
                  key={conv.id}
                  className={`transition-colors hover:bg-slate-50 ${
                    selected.has(conv.id) ? "bg-indigo-50/30" : ""
                  }`}
                >
                  <td className="px-3 py-3">
                    <button onClick={() => toggleSelect(conv.id)}>
                      {selected.has(conv.id) ? (
                        <CheckSquare className="h-4 w-4 text-indigo-600" />
                      ) : (
                        <Square className="h-4 w-4 text-slate-300" />
                      )}
                    </button>
                  </td>
                  <td className="px-3 py-3">
                    <p className="font-medium text-slate-900">
                      {conv.customer_name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {conv.customer_email}
                    </p>
                  </td>
                  <td className="px-3 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        conv.status === "open"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {conv.status}
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    <select
                      value={conv.priority || "normal"}
                      onChange={(e) =>
                        inlineChangePriority(conv.id, e.target.value)
                      }
                      className={`rounded-full border-0 px-2 py-0.5 text-xs font-medium cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-200 ${
                        priorityColors[conv.priority || "normal"]
                      }`}
                    >
                      <option value="urgent">urgent</option>
                      <option value="high">high</option>
                      <option value="normal">normal</option>
                      <option value="low">low</option>
                    </select>
                  </td>
                  <td className="px-3 py-3">
                    <select
                      value={conv.assigned_to ?? ""}
                      onChange={(e) => inlineAssign(conv.id, e.target.value)}
                      className="rounded border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-200"
                    >
                      <option value="">Unassigned</option>
                      {staff.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.full_name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-3 text-xs text-slate-500">
                    {new Date(conv.updated_at).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </td>
                  <td className="px-3 py-3">
                    <button
                      onClick={() => onViewConversation(conv.id)}
                      className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="border-t border-slate-200 bg-slate-50 px-5 py-2.5 text-xs text-slate-500">
            Showing {filtered.length} of {conversations.length} conversations
          </div>
        </div>
      )}
    </div>
  );
}
