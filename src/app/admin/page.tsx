import { createClient } from "@/lib/supabase/server";
import { Users, MessageSquare, CheckCircle2, MessagesSquare } from "lucide-react";

export default async function AdminDashboardPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user!.id)
    .single();

  const companyId = profile!.company_id;

  // Fetch stats in parallel
  const [staffRes, openRes, closedRes, messagesRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("company_id", companyId),
    supabase
      .from("conversations")
      .select("id", { count: "exact", head: true })
      .eq("company_id", companyId)
      .eq("status", "open"),
    supabase
      .from("conversations")
      .select("id", { count: "exact", head: true })
      .eq("company_id", companyId)
      .eq("status", "closed"),
    supabase
      .from("messages")
      .select("id, conversations!inner(company_id)", {
        count: "exact",
        head: true,
      })
      .eq("conversations.company_id", companyId),
  ]);

  const stats = [
    {
      label: "Total Staff",
      value: staffRes.count ?? 0,
      icon: Users,
      color: "text-blue-600 bg-blue-50",
    },
    {
      label: "Open Conversations",
      value: openRes.count ?? 0,
      icon: MessageSquare,
      color: "text-emerald-600 bg-emerald-50",
    },
    {
      label: "Closed Conversations",
      value: closedRes.count ?? 0,
      icon: CheckCircle2,
      color: "text-slate-600 bg-slate-100",
    },
    {
      label: "Total Messages",
      value: messagesRes.count ?? 0,
      icon: MessagesSquare,
      color: "text-violet-600 bg-violet-50",
    },
  ];

  return (
    <>
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Welcome back, {(profile?.full_name ?? "").split(" ")[0] || "Admin"}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Here&apos;s an overview of your workspace.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div
            key={label}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">{label}</p>
                <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
                  {value}
                </p>
              </div>
              <div className={`rounded-lg p-2.5 ${color}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
