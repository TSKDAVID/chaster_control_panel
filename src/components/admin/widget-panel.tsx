"use client";

import { useEffect, useState } from "react";
import { Code2, Copy, Check, Users, ExternalLink } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Profile, WidgetCustomer } from "@/lib/supabase/types";
import WidgetCustomize from "./widget-customize";
import BlockedVisitors from "./blocked-visitors";

export default function WidgetPanel({ profile }: { profile: Profile }) {
  const [customers, setCustomers] = useState<WidgetCustomer[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState<string | null>(null);

  const widgetUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/widget.js`
      : "https://yoursite.com/widget.js";

  const embedSnippet = `<script src="${widgetUrl}" data-company-id="${profile.company_id}"></script>`;

  useEffect(() => {
    async function fetchCustomers() {
      const supabase = createClient();
      const { data } = await supabase
        .from("widget_customers")
        .select("*")
        .eq("company_id", profile.company_id)
        .order("created_at", { ascending: false });

      if (data) setCustomers(data);
      setLoading(false);
    }
    fetchCustomers();
  }, [profile.company_id]);

  function copyToClipboard(text: string, key: string) {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  }

  return (
    <div className="mx-auto max-w-7xl px-6 py-8 lg:px-8">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Chat Widget
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Embed a chat widget on your website so customers can reach you
          directly.
        </p>
      </div>

      <div className="space-y-6">
        {/* Widget Customization */}
        {profile.role === "admin" && <WidgetCustomize profile={profile} />}

        {/* Embed Code */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center gap-3 border-b border-slate-200 px-6 py-4">
            <Code2 className="h-5 w-5 text-slate-400" />
            <h2 className="font-semibold text-slate-900">Embed Code</h2>
          </div>
          <div className="px-6 py-5">
            <p className="mb-3 text-sm text-slate-600">
              Add this snippet to your website, right before the closing{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-mono text-slate-700">
                &lt;/body&gt;
              </code>{" "}
              tag:
            </p>
            <div className="relative">
              <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm font-mono text-slate-800">
                {embedSnippet}
              </pre>
              <button
                onClick={() => copyToClipboard(embedSnippet, "snippet")}
                className="absolute right-3 top-3 rounded-md border border-slate-200 bg-white p-1.5 text-slate-500 hover:text-slate-700 transition-colors"
              >
                {copied === "snippet" ? (
                  <Check className="h-4 w-4 text-emerald-500" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Widget URL */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center gap-3 border-b border-slate-200 px-6 py-4">
            <ExternalLink className="h-5 w-5 text-slate-400" />
            <h2 className="font-semibold text-slate-900">Widget Script URL</h2>
          </div>
          <div className="px-6 py-5">
            <div className="relative">
              <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5">
                <span className="flex-1 truncate text-sm font-mono text-slate-700">
                  {widgetUrl}
                </span>
                <button
                  onClick={() => copyToClipboard(widgetUrl, "url")}
                  className="flex-shrink-0 rounded-md border border-slate-200 bg-white p-1.5 text-slate-500 hover:text-slate-700 transition-colors"
                >
                  {copied === "url" ? (
                    <Check className="h-4 w-4 text-emerald-500" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Blocked Visitors */}
        {profile.role === "admin" && (
          <BlockedVisitors
            companyId={profile.company_id}
            currentUserId={profile.id}
          />
        )}

        {/* Connected Customers */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center gap-3 border-b border-slate-200 px-6 py-4">
            <Users className="h-5 w-5 text-slate-400" />
            <h2 className="font-semibold text-slate-900">
              Widget Customers
            </h2>
            <span className="ml-auto rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
              {customers.length}
            </span>
          </div>
          <div className="px-6 py-5">
            {loading ? (
              <p className="text-sm text-slate-500">Loading customers...</p>
            ) : customers.length === 0 ? (
              <p className="text-sm text-slate-500">
                No widget customers yet. Once someone uses the chat widget on
                your site, they will appear here.
              </p>
            ) : (
              <div className="overflow-hidden rounded-lg border border-slate-200">
                <table className="min-w-full divide-y divide-slate-200">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                        Name
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                        Email
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                        First Seen
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {customers.map((customer) => (
                      <tr key={customer.id}>
                        <td className="whitespace-nowrap px-4 py-3 text-sm font-medium text-slate-900">
                          {customer.name}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-sm text-slate-600">
                          {customer.email}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-sm text-slate-500">
                          {new Date(customer.created_at).toLocaleDateString(
                            undefined,
                            {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            }
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
