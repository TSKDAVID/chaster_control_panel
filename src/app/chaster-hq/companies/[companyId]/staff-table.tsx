"use client";

import { useState } from "react";
import { Shield, Ban, CheckCircle2, Trash2 } from "lucide-react";
import { suspendUser, unsuspendUser, hqDeleteUser, hqUpdateUserRole } from "../../actions";
import type { Profile } from "@/lib/supabase/types";

export default function CompanyStaffTable({ staff }: { staff: Profile[] }) {
  const [loading, setLoading] = useState<string | null>(null);

  async function handleAction(fn: () => Promise<{ error?: string; success?: boolean }>, id: string) {
    setLoading(id);
    const res = await fn();
    if (res.error) alert(res.error);
    setLoading(null);
  }

  if (staff.length === 0) {
    return <p className="text-sm text-neutral-500">No staff members.</p>;
  }

  return (
    <div className="overflow-hidden rounded-xl border border-hq-border bg-hq-surface">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-hq-border text-left">
            <th className="px-5 py-3 font-medium text-neutral-400">Name</th>
            <th className="px-5 py-3 font-medium text-neutral-400">Email</th>
            <th className="px-5 py-3 font-medium text-neutral-400">Role</th>
            <th className="px-5 py-3 font-medium text-neutral-400">Status</th>
            <th className="px-5 py-3 font-medium text-neutral-400 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-hq-border">
          {staff.map((m) => (
            <tr key={m.id} className="hover:bg-white/[0.02]">
              <td className="px-5 py-3 text-white font-medium">{m.full_name}</td>
              <td className="px-5 py-3 text-neutral-400">{m.email}</td>
              <td className="px-5 py-3">
                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                  m.role === "super-admin" ? "bg-red-950/50 text-red-400" : m.role === "admin" ? "bg-violet-950/50 text-violet-400" : "bg-neutral-800 text-neutral-400"
                }`}>
                  {m.role === "super-admin" && <Shield className="h-3 w-3" />}
                  {m.role}
                </span>
              </td>
              <td className="px-5 py-3">
                {m.is_suspended ? (
                  <span className="text-xs text-red-400">Suspended</span>
                ) : (
                  <span className="text-xs text-emerald-400">Active</span>
                )}
              </td>
              <td className="px-5 py-3 text-right">
                {m.role !== "super-admin" && (
                  <div className="flex items-center justify-end gap-1">
                    <button
                      onClick={() => handleAction(() => hqUpdateUserRole(m.id, m.role === "admin" ? "staff" : "admin"), m.id)}
                      disabled={loading === m.id}
                      className="rounded px-2 py-1 text-xs text-neutral-400 hover:bg-hq-sidebar-hover hover:text-neutral-200 disabled:opacity-50"
                    >
                      {m.role === "admin" ? "Demote" : "Promote"}
                    </button>
                    {m.is_suspended ? (
                      <button onClick={() => handleAction(() => unsuspendUser(m.id), m.id)} disabled={loading === m.id}
                        className="rounded px-2 py-1 text-xs text-emerald-400 hover:bg-emerald-950/50 disabled:opacity-50">
                        <CheckCircle2 className="h-3 w-3 inline mr-1" />Unsuspend
                      </button>
                    ) : (
                      <button onClick={() => handleAction(() => suspendUser(m.id), m.id)} disabled={loading === m.id}
                        className="rounded px-2 py-1 text-xs text-amber-400 hover:bg-amber-950/50 disabled:opacity-50">
                        <Ban className="h-3 w-3 inline mr-1" />Suspend
                      </button>
                    )}
                    <button
                      onClick={() => { if (confirm(`Delete ${m.full_name}?`)) handleAction(() => hqDeleteUser(m.id), m.id); }}
                      disabled={loading === m.id}
                      className="rounded px-2 py-1 text-xs text-red-400 hover:bg-red-950/50 disabled:opacity-50"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
