import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function ConversationsPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("company_id")
    .eq("id", user!.id)
    .single();

  const { data: conversations } = await supabase
    .from("conversations")
    .select("*, assigned:profiles!conversations_assigned_to_fkey(full_name)")
    .eq("company_id", profile!.company_id)
    .order("updated_at", { ascending: false });

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Conversations
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          View and manage all customer conversations.
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50">
              <th className="px-5 py-3 font-medium text-slate-600">
                Customer Name
              </th>
              <th className="px-5 py-3 font-medium text-slate-600">Email</th>
              <th className="px-5 py-3 font-medium text-slate-600">Status</th>
              <th className="px-5 py-3 font-medium text-slate-600">
                Assigned To
              </th>
              <th className="px-5 py-3 font-medium text-slate-600">
                Last Updated
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(!conversations || conversations.length === 0) && (
              <tr>
                <td
                  colSpan={5}
                  className="px-5 py-10 text-center text-slate-400"
                >
                  No conversations yet.
                </td>
              </tr>
            )}
            {conversations?.map((convo) => {
              const assigned = convo.assigned as
                | { full_name: string }
                | null;

              return (
                <tr
                  key={convo.id}
                  className="transition-colors hover:bg-slate-50"
                >
                  <td className="px-5 py-3.5">
                    <Link
                      href={`/dashboard?conversation=${convo.id}`}
                      className="font-medium text-slate-900 hover:text-accent"
                    >
                      {convo.customer_name}
                    </Link>
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">
                    {convo.customer_email}
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        convo.status === "open"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {convo.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">
                    {assigned?.full_name ?? (
                      <span className="text-slate-400">Unassigned</span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-slate-500">
                    {new Date(convo.updated_at).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
