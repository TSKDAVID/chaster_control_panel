"use client";

import { useState, useEffect } from "react";
import { ShieldBan, Plus, Trash2, Mail, Globe } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface BlockedEntry {
  id: string;
  email: string | null;
  ip_address: string | null;
  reason: string | null;
  created_at: string;
}

export default function BlockedVisitors({
  companyId,
  currentUserId,
}: {
  companyId: string;
  currentUserId: string;
}) {
  const [entries, setEntries] = useState<BlockedEntry[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [email, setEmail] = useState("");
  const [ip, setIp] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from("blocked_visitors")
        .select("*")
        .eq("company_id", companyId)
        .order("created_at", { ascending: false });
      setEntries(data || []);
    }
    load();
  }, [companyId]);

  async function handleBlock() {
    if (!email.trim() && !ip.trim()) return;
    setSaving(true);
    const { data } = await supabase
      .from("blocked_visitors")
      .insert({
        company_id: companyId,
        email: email.trim() || null,
        ip_address: ip.trim() || null,
        reason: reason.trim() || null,
        blocked_by: currentUserId,
      })
      .select()
      .single();

    if (data) {
      setEntries((prev) => [data, ...prev]);
      setEmail("");
      setIp("");
      setReason("");
      setShowForm(false);
    }
    setSaving(false);
  }

  async function handleUnblock(id: string) {
    await supabase.from("blocked_visitors").delete().eq("id", id);
    setEntries((prev) => prev.filter((e) => e.id !== id));
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <div className="flex items-center gap-2">
          <ShieldBan className="h-4 w-4 text-red-500" />
          <h3 className="text-sm font-semibold text-slate-800">
            Blocked Visitors
          </h3>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
            {entries.length}
          </span>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-100 transition-colors"
        >
          <Plus className="h-3 w-3" />
          Block
        </button>
      </div>

      {showForm && (
        <div className="border-b border-slate-100 bg-red-50/30 p-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Email address
              </label>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="abusive@example.com"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-red-200"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                IP address (optional)
              </label>
              <input
                value={ip}
                onChange={(e) => setIp(e.target.value)}
                placeholder="192.168.1.1"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-red-200"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Reason
            </label>
            <input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Abusive language, spam, etc."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-red-200"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleBlock}
              disabled={saving || (!email.trim() && !ip.trim())}
              className="rounded-lg bg-red-600 px-4 py-2 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50 transition-colors"
            >
              {saving ? "Blocking..." : "Block Visitor"}
            </button>
            <button
              onClick={() => setShowForm(false)}
              className="rounded-lg px-4 py-2 text-xs text-slate-500 hover:bg-slate-100 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="divide-y divide-slate-100">
        {entries.map((entry) => (
          <div
            key={entry.id}
            className="flex items-center gap-4 px-5 py-3 group"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-100">
              <ShieldBan className="h-4 w-4 text-red-500" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 text-xs">
                {entry.email && (
                  <span className="inline-flex items-center gap-1 text-slate-700 font-medium">
                    <Mail className="h-3 w-3 text-slate-400" />
                    {entry.email}
                  </span>
                )}
                {entry.ip_address && (
                  <span className="inline-flex items-center gap-1 text-slate-500">
                    <Globe className="h-3 w-3 text-slate-400" />
                    {entry.ip_address}
                  </span>
                )}
              </div>
              {entry.reason && (
                <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                  {entry.reason}
                </p>
              )}
            </div>
            <span className="text-[10px] text-slate-400">
              {new Date(entry.created_at).toLocaleDateString()}
            </span>
            <button
              onClick={() => handleUnblock(entry.id)}
              className="hidden group-hover:block text-slate-400 hover:text-red-500 transition-colors"
              title="Unblock"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
        {entries.length === 0 && (
          <div className="px-5 py-8 text-center">
            <ShieldBan className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-2 text-xs text-slate-400">
              No blocked visitors. Your chat is open to everyone.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
