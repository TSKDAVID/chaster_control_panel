"use client";

import { useState } from "react";
import { UserPlus, MoreVertical, ShieldCheck, Trash2 } from "lucide-react";
import type { Profile, UserRole } from "@/lib/supabase/types";
import { updateStaffRole, deleteStaffMember } from "./actions";
import CreateUserForm from "./create-user-form";

export default function StaffTable({ staff }: { staff: Profile[] }) {
  const [showForm, setShowForm] = useState(false);
  const [menuOpen, setMenuOpen] = useState<string | null>(null);
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleRoleChange(id: string, newRole: UserRole) {
    setLoading(id);
    setError(null);
    const res = await updateStaffRole(id, newRole);
    if (res.error) setError(res.error);
    setLoading(null);
    setMenuOpen(null);
  }

  async function handleDelete(id: string, name: string) {
    if (!window.confirm(`Remove ${name} from the team? This cannot be undone.`))
      return;
    setLoading(id);
    setError(null);
    const res = await deleteStaffMember(id);
    if (res.error) setError(res.error);
    setLoading(null);
    setMenuOpen(null);
  }

  return (
    <>
      <div className="mb-5 flex items-center justify-between">
        {error && (
          <p className="text-sm text-red-600 bg-red-50 px-3 py-1.5 rounded-lg">
            {error}
          </p>
        )}
        <div className="ml-auto">
          <button
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
          >
            <UserPlus className="h-4 w-4" />
            Create User
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50">
              <th className="px-5 py-3 font-medium text-slate-600">Name</th>
              <th className="px-5 py-3 font-medium text-slate-600">Email</th>
              <th className="px-5 py-3 font-medium text-slate-600">Role</th>
              <th className="px-5 py-3 font-medium text-slate-600">Joined</th>
              <th className="px-5 py-3 font-medium text-slate-600 w-12"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {staff.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-5 py-10 text-center text-slate-400"
                >
                  No staff members yet.
                </td>
              </tr>
            )}
            {staff.map((member) => (
              <tr
                key={member.id}
                className="transition-colors hover:bg-slate-50"
              >
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent/10 text-xs font-semibold uppercase text-accent">
                      {(member.full_name ?? "")
                        .split(" ")
                        .filter(Boolean)
                        .map((n) => n[0])
                        .join("")
                        .slice(0, 2) || "?"}
                    </div>
                    <span className="font-medium text-slate-900">
                      {member.full_name}
                    </span>
                  </div>
                </td>
                <td className="px-5 py-3.5 text-slate-600">{member.email}</td>
                <td className="px-5 py-3.5">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      member.role === "admin"
                        ? "bg-violet-50 text-violet-700"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {member.role}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-slate-500">
                  {new Date(member.created_at).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </td>
                <td className="px-5 py-3.5">
                  <div className="relative">
                    <button
                      onClick={() =>
                        setMenuOpen(menuOpen === member.id ? null : member.id)
                      }
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
                    >
                      <MoreVertical className="h-4 w-4" />
                    </button>
                    {menuOpen === member.id && (
                      <>
                        <div
                          className="fixed inset-0 z-10"
                          onClick={() => setMenuOpen(null)}
                        />
                        <div className="absolute right-0 top-8 z-20 w-48 rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
                          <button
                            onClick={() =>
                              handleRoleChange(
                                member.id,
                                member.role === "admin" ? "staff" : "admin"
                              )
                            }
                            disabled={loading === member.id}
                            className="flex w-full items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                          >
                            <ShieldCheck className="h-4 w-4" />
                            {member.role === "admin"
                              ? "Demote to Staff"
                              : "Promote to Admin"}
                          </button>
                          <button
                            onClick={() =>
                              handleDelete(member.id, member.full_name)
                            }
                            disabled={loading === member.id}
                            className="flex w-full items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50"
                          >
                            <Trash2 className="h-4 w-4" />
                            Remove Member
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showForm && <CreateUserForm onClose={() => setShowForm(false)} />}
    </>
  );
}
