"use client";

import { useEffect, useState } from "react";
import {
  UserPlus,
  Loader2,
  Shield,
  ShieldOff,
  Trash2,
  ChevronDown,
  UserX,
  UserCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/supabase/types";
import CreateUserForm from "@/app/admin/staff/create-user-form";
import PresenceDot from "@/components/presence-dot";

export default function StaffManagement({
  profile,
  getStatus,
}: {
  profile: Profile;
  getStatus?: (uid: string) => "online" | "away" | "offline";
}) {
  const [staff, setStaff] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [actionMenu, setActionMenu] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    type: "suspend" | "unsuspend" | "delete" | "role";
    member: Profile;
    role?: "admin" | "staff";
  } | null>(null);
  const [suspendReason, setSuspendReason] = useState("");
  const [saving, setSaving] = useState(false);
  const supabase = createClient();

  const fetchStaff = async () => {
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("company_id", profile.company_id)
      .order("created_at", { ascending: false });
    setStaff(data ?? []);
    setLoading(false);
  };

  useEffect(() => {
    fetchStaff();
  }, [profile.company_id]);

  const handleFormClose = () => {
    setShowForm(false);
    fetchStaff();
  };

  async function handleSuspend(member: Profile) {
    setSaving(true);
    await supabase
      .from("profiles")
      .update({
        is_suspended: true,
        suspended_at: new Date().toISOString(),
        suspended_by: profile.id,
        suspended_reason: suspendReason || null,
      })
      .eq("id", member.id);
    setSaving(false);
    setConfirmAction(null);
    setSuspendReason("");
    fetchStaff();
  }

  async function handleUnsuspend(member: Profile) {
    setSaving(true);
    await supabase
      .from("profiles")
      .update({
        is_suspended: false,
        suspended_at: null,
        suspended_by: null,
        suspended_reason: null,
      })
      .eq("id", member.id);
    setSaving(false);
    setConfirmAction(null);
    fetchStaff();
  }

  async function handleRoleChange(member: Profile, newRole: "admin" | "staff") {
    setSaving(true);
    await supabase
      .from("profiles")
      .update({ role: newRole })
      .eq("id", member.id);
    setSaving(false);
    setConfirmAction(null);
    fetchStaff();
  }

  async function handleDelete(member: Profile) {
    setSaving(true);
    // Delete profile (cascade will handle related records)
    await supabase.from("profiles").delete().eq("id", member.id);
    setSaving(false);
    setConfirmAction(null);
    fetchStaff();
  }

  const onlineCount = staff.filter(
    (m) => getStatus && getStatus(m.id) === "online"
  ).length;
  const suspendedCount = staff.filter((m) => m.is_suspended).length;

  return (
    <div className="mx-auto max-w-7xl px-6 py-8 lg:px-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Staff Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {staff.length} member{staff.length !== 1 ? "s" : ""} &middot;{" "}
            {onlineCount} online
            {suspendedCount > 0 && (
              <span className="text-red-500">
                {" "}
                &middot; {suspendedCount} suspended
              </span>
            )}
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
        >
          <UserPlus className="h-4 w-4" />
          Add Staff
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="px-5 py-3 font-medium text-slate-600">Name</th>
                <th className="px-5 py-3 font-medium text-slate-600">Email</th>
                <th className="px-5 py-3 font-medium text-slate-600">Role</th>
                <th className="px-5 py-3 font-medium text-slate-600">Status</th>
                <th className="px-5 py-3 font-medium text-slate-600">Joined</th>
                <th className="px-5 py-3 font-medium text-slate-600 text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {staff.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-10 text-center text-slate-400"
                  >
                    No staff members yet.
                  </td>
                </tr>
              )}
              {staff.map((member) => {
                const isMe = member.id === profile.id;
                const isSuspended = member.is_suspended;

                return (
                  <tr
                    key={member.id}
                    className={`transition-colors hover:bg-slate-50 ${
                      isSuspended ? "opacity-60" : ""
                    }`}
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <div
                            className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold uppercase ${
                              isSuspended
                                ? "bg-red-100 text-red-600"
                                : "bg-indigo-100 text-indigo-600"
                            }`}
                          >
                            {(member.full_name ?? "")
                              .split(" ")
                              .filter(Boolean)
                              .map((n) => n[0])
                              .join("")
                              .slice(0, 2) || "?"}
                          </div>
                          {getStatus && !isSuspended && (
                            <span className="absolute -bottom-0.5 -right-0.5">
                              <PresenceDot status={getStatus(member.id)} />
                            </span>
                          )}
                        </div>
                        <div>
                          <span className="font-medium text-slate-900">
                            {member.full_name}
                          </span>
                          {isMe && (
                            <span className="ml-1.5 text-[10px] font-medium text-indigo-500">
                              (you)
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {member.email}
                    </td>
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
                    <td className="px-5 py-3.5">
                      {isSuspended ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-700">
                          <UserX className="h-3 w-3" />
                          Suspended
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                          <UserCheck className="h-3 w-3" />
                          Active
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-slate-500">
                      {new Date(member.created_at).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {!isMe && (
                        <div className="relative inline-block">
                          <button
                            onClick={() =>
                              setActionMenu(
                                actionMenu === member.id ? null : member.id
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors"
                          >
                            Manage
                            <ChevronDown className="h-3 w-3" />
                          </button>

                          {actionMenu === member.id && (
                            <div className="absolute right-0 top-full z-20 mt-1 w-48 rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
                              {/* Role change */}
                              <button
                                onClick={() => {
                                  setActionMenu(null);
                                  setConfirmAction({
                                    type: "role",
                                    member,
                                    role:
                                      member.role === "admin"
                                        ? "staff"
                                        : "admin",
                                  });
                                }}
                                className="flex w-full items-center gap-2 px-3 py-2 text-xs text-slate-700 hover:bg-slate-50"
                              >
                                <Shield className="h-3.5 w-3.5" />
                                Change to{" "}
                                {member.role === "admin" ? "Staff" : "Admin"}
                              </button>

                              {/* Suspend / Unsuspend */}
                              {isSuspended ? (
                                <button
                                  onClick={() => {
                                    setActionMenu(null);
                                    setConfirmAction({
                                      type: "unsuspend",
                                      member,
                                    });
                                  }}
                                  className="flex w-full items-center gap-2 px-3 py-2 text-xs text-emerald-700 hover:bg-emerald-50"
                                >
                                  <ShieldOff className="h-3.5 w-3.5" />
                                  Unsuspend
                                </button>
                              ) : (
                                <button
                                  onClick={() => {
                                    setActionMenu(null);
                                    setConfirmAction({
                                      type: "suspend",
                                      member,
                                    });
                                  }}
                                  className="flex w-full items-center gap-2 px-3 py-2 text-xs text-amber-700 hover:bg-amber-50"
                                >
                                  <ShieldOff className="h-3.5 w-3.5" />
                                  Suspend
                                </button>
                              )}

                              <div className="my-1 border-t border-slate-100" />

                              {/* Delete */}
                              <button
                                onClick={() => {
                                  setActionMenu(null);
                                  setConfirmAction({
                                    type: "delete",
                                    member,
                                  });
                                }}
                                className="flex w-full items-center gap-2 px-3 py-2 text-xs text-red-600 hover:bg-red-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Remove from team
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {showForm && <CreateUserForm onClose={handleFormClose} />}

      {/* Confirmation Modal */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl">
            {confirmAction.type === "suspend" && (
              <>
                <h3 className="text-lg font-semibold text-slate-900">
                  Suspend {confirmAction.member.full_name}?
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  They won&apos;t be able to log in or access the dashboard
                  until unsuspended.
                </p>
                <div className="mt-4">
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Reason (optional)
                  </label>
                  <input
                    type="text"
                    value={suspendReason}
                    onChange={(e) => setSuspendReason(e.target.value)}
                    placeholder="e.g. Policy violation, leave of absence..."
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  />
                </div>
                <div className="mt-5 flex justify-end gap-2">
                  <button
                    onClick={() => {
                      setConfirmAction(null);
                      setSuspendReason("");
                    }}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => handleSuspend(confirmAction.member)}
                    disabled={saving}
                    className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-50"
                  >
                    {saving ? "Suspending..." : "Suspend"}
                  </button>
                </div>
              </>
            )}

            {confirmAction.type === "unsuspend" && (
              <>
                <h3 className="text-lg font-semibold text-slate-900">
                  Unsuspend {confirmAction.member.full_name}?
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  They&apos;ll regain access to the dashboard.
                </p>
                <div className="mt-5 flex justify-end gap-2">
                  <button
                    onClick={() => setConfirmAction(null)}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => handleUnsuspend(confirmAction.member)}
                    disabled={saving}
                    className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {saving ? "Unsuspending..." : "Unsuspend"}
                  </button>
                </div>
              </>
            )}

            {confirmAction.type === "role" && (
              <>
                <h3 className="text-lg font-semibold text-slate-900">
                  Change role to {confirmAction.role}?
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  {confirmAction.member.full_name} will be changed from{" "}
                  <strong>{confirmAction.member.role}</strong> to{" "}
                  <strong>{confirmAction.role}</strong>.
                  {confirmAction.role === "admin" &&
                    " They'll have full access to settings, staff, and billing."}
                </p>
                <div className="mt-5 flex justify-end gap-2">
                  <button
                    onClick={() => setConfirmAction(null)}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() =>
                      handleRoleChange(
                        confirmAction.member,
                        confirmAction.role!
                      )
                    }
                    disabled={saving}
                    className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                  >
                    {saving ? "Updating..." : "Change Role"}
                  </button>
                </div>
              </>
            )}

            {confirmAction.type === "delete" && (
              <>
                <h3 className="text-lg font-semibold text-red-600">
                  Remove {confirmAction.member.full_name}?
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  This will permanently remove them from the team. Their
                  assigned conversations will become unassigned. This cannot be
                  undone.
                </p>
                <div className="mt-5 flex justify-end gap-2">
                  <button
                    onClick={() => setConfirmAction(null)}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => handleDelete(confirmAction.member)}
                    disabled={saving}
                    className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
                  >
                    {saving ? "Removing..." : "Remove"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Click-away listener for action menu */}
      {actionMenu && (
        <div
          className="fixed inset-0 z-10"
          onClick={() => setActionMenu(null)}
        />
      )}
    </div>
  );
}
