import Link from "next/link";
import { ArrowLeft, Users, MessageSquare, Palette, Zap, Ban, CheckCircle2 } from "lucide-react";
import { fetchCompanyDetail } from "../../queries";
import CompanyStaffTable from "./staff-table";
import CompanyConversations from "./conversations-table";

export default async function CompanyDetailPage({ params }: { params: Promise<{ companyId: string }> }) {
  const { companyId } = await params;
  const data = await fetchCompanyDetail(companyId);

  if (!data.company) {
    return (
      <div className="py-20 text-center">
        <p className="text-neutral-400">Company not found.</p>
        <Link href="/chaster-hq/companies" className="mt-4 inline-block text-sm text-hq-crimson hover:underline">Back to Companies</Link>
      </div>
    );
  }

  const c = data.company;

  return (
    <div>
      <Link href="/chaster-hq/companies" className="inline-flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-300 mb-6">
        <ArrowLeft className="h-4 w-4" /> All Companies
      </Link>

      {/* Company Header */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-hq-crimson-muted/40 text-lg font-bold text-red-400">
              {c.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">{c.name}</h1>
              <p className="text-xs text-neutral-500 font-mono">{c.id}</p>
            </div>
          </div>
        </div>
        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${c.is_active !== false ? "bg-emerald-950/50 text-emerald-400 ring-1 ring-emerald-800/50" : "bg-red-950/50 text-red-400 ring-1 ring-red-800/50"}`}>
          {c.is_active !== false ? <><CheckCircle2 className="h-3 w-3" /> Active</> : <><Ban className="h-3 w-3" /> Suspended</>}
        </span>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        {[
          { label: "Staff", value: data.staff.length, icon: Users },
          { label: "Conversations", value: data.conversations.length, icon: MessageSquare },
          { label: "Messages", value: data.totalMessages, icon: MessageSquare },
          { label: "Canned Responses", value: data.cannedResponseCount, icon: Zap },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-hq-border bg-hq-surface p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs text-neutral-500">{s.label}</p>
              <s.icon className="h-3.5 w-3.5 text-neutral-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-white">{s.value.toLocaleString()}</p>
          </div>
        ))}
      </div>

      {/* Widget Settings */}
      {data.widgetSettings && (
        <div className="mb-8 rounded-xl border border-hq-border bg-hq-surface p-5">
          <div className="flex items-center gap-2 mb-3">
            <Palette className="h-4 w-4 text-hq-crimson" />
            <h2 className="text-sm font-semibold text-white">Widget Settings</h2>
          </div>
          <div className="grid grid-cols-3 gap-4 text-sm">
            <div>
              <p className="text-neutral-500">Color</p>
              <div className="flex items-center gap-2 mt-1">
                <span className="h-4 w-4 rounded-full" style={{ backgroundColor: data.widgetSettings.primary_color }} />
                <span className="text-neutral-300 font-mono text-xs">{data.widgetSettings.primary_color}</span>
              </div>
            </div>
            <div>
              <p className="text-neutral-500">Position</p>
              <p className="text-neutral-300 mt-1">{data.widgetSettings.position}</p>
            </div>
            <div>
              <p className="text-neutral-500">Welcome</p>
              <p className="text-neutral-300 mt-1 truncate">{data.widgetSettings.welcome_message}</p>
            </div>
          </div>
        </div>
      )}

      {/* Staff */}
      <div className="mb-8">
        <h2 className="text-lg font-semibold text-white mb-4">Staff Members</h2>
        <CompanyStaffTable staff={data.staff} />
      </div>

      {/* Conversations */}
      <div>
        <h2 className="text-lg font-semibold text-white mb-4">Recent Conversations</h2>
        <CompanyConversations conversations={data.conversations} companyId={companyId} />
      </div>
    </div>
  );
}
