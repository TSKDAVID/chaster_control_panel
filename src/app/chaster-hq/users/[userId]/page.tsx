import Link from "next/link";
import { ArrowLeft, Shield, MessageSquare, Mail, Clock } from "lucide-react";
import { fetchUserDetail } from "../../queries";

export default async function UserDetailPage({ params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params;
  const data = await fetchUserDetail(userId);

  if (!data.profile) {
    return <p className="text-neutral-400 py-20 text-center">User not found.</p>;
  }

  const p = data.profile;
  const company = (p as unknown as { companies?: { name: string } }).companies;

  return (
    <div>
      <Link href="/chaster-hq/users" className="inline-flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-300 mb-6">
        <ArrowLeft className="h-4 w-4" /> All Users
      </Link>

      <div className="mb-8 flex items-center gap-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-hq-crimson-muted/40 text-lg font-bold text-red-400">
          {p.full_name.charAt(0).toUpperCase()}
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white">{p.full_name}</h1>
          <p className="text-sm text-neutral-500">{p.email}</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <span className={`rounded-full px-3 py-1 text-xs font-medium ${
            p.role === "super-admin" ? "bg-red-950/50 text-red-400" : p.role === "admin" ? "bg-violet-950/50 text-violet-400" : "bg-neutral-800 text-neutral-400"
          }`}>
            {p.role === "super-admin" && <Shield className="h-3 w-3 inline mr-1" />}{p.role}
          </span>
          {p.is_suspended && <span className="rounded-full bg-red-950/50 px-3 py-1 text-xs font-medium text-red-400">Suspended</span>}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-8">
        {[
          { label: "Company", value: company?.name || "—", icon: Shield },
          { label: "Assigned Conversations", value: data.assignedConversations, icon: MessageSquare },
          { label: "Messages Sent", value: data.messagesSent, icon: Mail },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-hq-border bg-hq-surface p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs text-neutral-500">{s.label}</p>
              <s.icon className="h-3.5 w-3.5 text-neutral-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-white">{typeof s.value === "number" ? s.value.toLocaleString() : s.value}</p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-hq-border bg-hq-surface p-5 mb-8">
        <h2 className="text-sm font-semibold text-white mb-3">Details</h2>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div><p className="text-neutral-500">User ID</p><p className="text-neutral-300 font-mono text-xs mt-1">{p.id}</p></div>
          <div><p className="text-neutral-500">Company ID</p><p className="text-neutral-300 font-mono text-xs mt-1">{p.company_id}</p></div>
          <div><p className="text-neutral-500">Joined</p><p className="text-neutral-300 mt-1">{new Date(p.created_at).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</p></div>
          {p.suspended_at && <div><p className="text-neutral-500">Suspended At</p><p className="text-red-400 mt-1">{new Date(p.suspended_at).toLocaleString()}</p></div>}
        </div>
      </div>

      {/* Audit trail for this user */}
      {data.auditLogs.length > 0 && (
        <div className="rounded-xl border border-hq-border bg-hq-surface">
          <div className="flex items-center gap-2 border-b border-hq-border px-5 py-4">
            <Clock className="h-4 w-4 text-hq-crimson" />
            <h2 className="text-sm font-semibold text-white">Audit Trail</h2>
          </div>
          <div className="divide-y divide-hq-border">
            {data.auditLogs.map((log) => (
              <div key={log.id} className="px-5 py-3 flex items-center justify-between">
                <div>
                  <p className="text-sm text-neutral-200">{log.action}</p>
                  <p className="text-xs text-neutral-500">by {log.actor_email}</p>
                </div>
                <span className="text-xs text-neutral-600">{new Date(log.created_at).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
