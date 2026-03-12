import { fetchAuditLogs } from "../queries";
import { ScrollText } from "lucide-react";

const actionColors: Record<string, string> = {
  "company.suspended": "text-red-400",
  "company.reactivated": "text-emerald-400",
  "user.suspended": "text-red-400",
  "user.unsuspended": "text-emerald-400",
  "user.deleted": "text-red-400",
  "user.role_changed": "text-amber-400",
  "user.updated": "text-blue-400",
  "announcement.created": "text-violet-400",
  "announcement.deleted": "text-neutral-400",
  "config.updated": "text-cyan-400",
};

export default async function AuditPage() {
  const logs = await fetchAuditLogs(100);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Audit Log</h1>
        <p className="mt-1 text-sm text-neutral-500">Every action taken from HQ is logged here.</p>
      </div>

      {logs.length === 0 ? (
        <div className="rounded-xl border border-hq-border bg-hq-surface p-12 text-center">
          <ScrollText className="mx-auto h-10 w-10 text-neutral-600" />
          <p className="mt-3 text-sm text-neutral-500">No audit events yet. Actions you take will appear here.</p>
        </div>
      ) : (
        <div className="rounded-xl border border-hq-border bg-hq-surface overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-hq-border text-left">
                <th className="px-5 py-3 font-medium text-neutral-400">Timestamp</th>
                <th className="px-5 py-3 font-medium text-neutral-400">Actor</th>
                <th className="px-5 py-3 font-medium text-neutral-400">Action</th>
                <th className="px-5 py-3 font-medium text-neutral-400">Entity</th>
                <th className="px-5 py-3 font-medium text-neutral-400">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hq-border">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-white/[0.02]">
                  <td className="px-5 py-3 text-xs text-neutral-500 whitespace-nowrap">
                    {new Date(log.created_at).toLocaleString()}
                  </td>
                  <td className="px-5 py-3 text-neutral-300">{log.actor_email}</td>
                  <td className="px-5 py-3">
                    <span className={`text-xs font-medium ${actionColors[log.action] || "text-neutral-400"}`}>
                      {log.action}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <span className="text-xs text-neutral-500">{log.entity_type}</span>
                    {log.entity_id && <span className="ml-1 text-xs text-neutral-600 font-mono">{log.entity_id.slice(0, 8)}</span>}
                  </td>
                  <td className="px-5 py-3 text-xs text-neutral-500 max-w-[200px] truncate">
                    {log.metadata && Object.keys(log.metadata).length > 0 ? JSON.stringify(log.metadata) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
