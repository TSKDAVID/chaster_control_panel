"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Shield, Ban, CheckCircle2, Trash2, Eye } from "lucide-react";
import { suspendUser, unsuspendUser, hqDeleteUser, hqUpdateUserRole } from "../actions";
import Link from "next/link";

interface UserRow {
  id: string;
  full_name: string;
  email: string;
  role: string;
  is_suspended: boolean;
  created_at: string;
  companies?: { name: string } | null;
}

export default function UsersTable({ users, initialSearch }: { users: UserRow[]; initialSearch: string }) {
  const [search, setSearch] = useState(initialSearch);
  const [loading, setLoading] = useState<string | null>(null);
  const router = useRouter();

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    router.push(`/chaster-hq/users?q=${encodeURIComponent(search)}`);
  }

  async function act(fn: () => Promise<{ error?: string }>, id: string) {
    setLoading(id);
    const res = await fn();
    if (res.error) alert(res.error);
    setLoading(null);
  }

  return (
    <>
      <form onSubmit={handleSearch} className="mb-4">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-600" />
          <input
            type="text"
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-hq-border bg-hq-surface py-2.5 pl-10 pr-3 text-sm text-neutral-200 placeholder:text-neutral-600 focus:border-hq-crimson focus:outline-none focus:ring-1 focus:ring-hq-crimson"
          />
        </div>
      </form>

      <div className="overflow-hidden rounded-xl border border-hq-border bg-hq-surface">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-hq-border text-left">
              <th className="px-5 py-3 font-medium text-neutral-400">Name</th>
              <th className="px-5 py-3 font-medium text-neutral-400">Email</th>
              <th className="px-5 py-3 font-medium text-neutral-400">Company</th>
              <th className="px-5 py-3 font-medium text-neutral-400">Role</th>
              <th className="px-5 py-3 font-medium text-neutral-400">Status</th>
              <th className="px-5 py-3 font-medium text-neutral-400 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hq-border">
            {users.length === 0 && (
              <tr><td colSpan={6} className="px-5 py-10 text-center text-neutral-500">No users found.</td></tr>
            )}
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-white/[0.02]">
                <td className="px-5 py-3 text-white font-medium">{u.full_name}</td>
                <td className="px-5 py-3 text-neutral-400">{u.email}</td>
                <td className="px-5 py-3 text-neutral-400">{u.companies?.name || "—"}</td>
                <td className="px-5 py-3">
                  <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                    u.role === "super-admin" ? "bg-red-950/50 text-red-400" : u.role === "admin" ? "bg-violet-950/50 text-violet-400" : "bg-neutral-800 text-neutral-400"
                  }`}>
                    {u.role === "super-admin" && <Shield className="h-3 w-3" />}
                    {u.role}
                  </span>
                </td>
                <td className="px-5 py-3">
                  {u.is_suspended
                    ? <span className="text-xs text-red-400">Suspended</span>
                    : <span className="text-xs text-emerald-400">Active</span>}
                </td>
                <td className="px-5 py-3 text-right">
                  {u.role !== "super-admin" ? (
                    <div className="flex items-center justify-end gap-1">
                      <Link href={`/chaster-hq/users/${u.id}`} className="rounded px-2 py-1 text-xs text-neutral-400 hover:bg-hq-sidebar-hover hover:text-neutral-200">
                        <Eye className="h-3 w-3 inline mr-1" />View
                      </Link>
                      <button onClick={() => act(() => hqUpdateUserRole(u.id, u.role === "admin" ? "staff" : "admin"), u.id)} disabled={loading === u.id}
                        className="rounded px-2 py-1 text-xs text-neutral-400 hover:bg-hq-sidebar-hover hover:text-neutral-200 disabled:opacity-50">
                        {u.role === "admin" ? "Demote" : "Promote"}
                      </button>
                      {u.is_suspended ? (
                        <button onClick={() => act(() => unsuspendUser(u.id), u.id)} disabled={loading === u.id}
                          className="rounded px-2 py-1 text-xs text-emerald-400 hover:bg-emerald-950/50 disabled:opacity-50">
                          <CheckCircle2 className="h-3 w-3 inline mr-1" />Unsuspend
                        </button>
                      ) : (
                        <button onClick={() => act(() => suspendUser(u.id), u.id)} disabled={loading === u.id}
                          className="rounded px-2 py-1 text-xs text-amber-400 hover:bg-amber-950/50 disabled:opacity-50">
                          <Ban className="h-3 w-3 inline mr-1" />Suspend
                        </button>
                      )}
                      <button onClick={() => { if (confirm(`Delete ${u.full_name}?`)) act(() => hqDeleteUser(u.id), u.id); }} disabled={loading === u.id}
                        className="rounded px-2 py-1 text-xs text-red-400 hover:bg-red-950/50 disabled:opacity-50">
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs text-red-400/50"><Shield className="h-3 w-3 inline mr-1" />Protected</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="border-t border-hq-border px-5 py-2.5 text-xs text-neutral-600">{users.length} users</div>
      </div>
    </>
  );
}
