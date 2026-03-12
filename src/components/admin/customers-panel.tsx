"use client";

import { useEffect, useState } from "react";
import {
  Search,
  Globe,
  Monitor,
  MessageSquare,
  Eye,
  MapPin,
  ExternalLink,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Profile, WidgetCustomer } from "@/lib/supabase/types";

interface CustomerWithStats extends WidgetCustomer {
  conversation_count?: number;
}

export default function CustomersPanel({ profile }: { profile: Profile }) {
  const [customers, setCustomers] = useState<CustomerWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCustomer, setSelectedCustomer] =
    useState<CustomerWithStats | null>(null);

  useEffect(() => {
    async function fetchCustomers() {
      const supabase = createClient();
      const { data } = await supabase
        .from("widget_customers")
        .select("*")
        .eq("company_id", profile.company_id)
        .order("created_at", { ascending: false });

      if (data) {
        const enriched = await Promise.all(
          data.map(async (customer) => {
            const { count: convCount } = await supabase
              .from("conversations")
              .select("id", { count: "exact", head: true })
              .eq("company_id", profile.company_id)
              .eq("customer_email", customer.email);
            return { ...customer, conversation_count: convCount ?? 0 };
          })
        );
        setCustomers(enriched);
      }
      setLoading(false);
    }
    fetchCustomers();
  }, [profile.company_id]);

  const filtered = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="mx-auto max-w-7xl px-6 py-8 lg:px-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Customers
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {customers.length} customer{customers.length !== 1 ? "s" : ""} from widget interactions.
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="mb-6 relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          placeholder="Search by name or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
        />
      </div>

      <div className="flex gap-6">
        {/* Table */}
        <div className="flex-1 rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="px-5 py-3 font-medium text-slate-600">Customer</th>
                <th className="px-5 py-3 font-medium text-slate-600">Location</th>
                <th className="px-5 py-3 font-medium text-slate-600 text-center">Chats</th>
                <th className="px-5 py-3 font-medium text-slate-600 text-center">Visits</th>
                <th className="px-5 py-3 font-medium text-slate-600">Last Seen</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                    Loading customers...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                    {search ? "No customers match your search." : "No customers yet."}
                  </td>
                </tr>
              ) : (
                filtered.map((customer) => (
                  <tr
                    key={customer.id}
                    onClick={() => setSelectedCustomer(customer)}
                    className={`cursor-pointer transition-colors hover:bg-slate-50 ${
                      selectedCustomer?.id === customer.id ? "bg-indigo-50" : ""
                    }`}
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-600">
                          {customer.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium text-slate-900">{customer.name}</p>
                          <p className="text-xs text-slate-500">{customer.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      {customer.city || customer.country ? (
                        <span className="inline-flex items-center gap-1 text-xs text-slate-600">
                          <MapPin className="h-3 w-3 text-slate-400" />
                          {[customer.city, customer.country].filter(Boolean).join(", ")}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">--</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-700">
                        <MessageSquare className="h-3 w-3 text-slate-400" />
                        {customer.conversation_count}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      <span className="inline-flex items-center gap-1 text-xs text-slate-600">
                        <Eye className="h-3 w-3 text-slate-400" />
                        {customer.visit_count}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">
                      {customer.last_seen_at
                        ? new Date(customer.last_seen_at).toLocaleDateString("en-US", {
                            month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
                          })
                        : new Date(customer.created_at).toLocaleDateString("en-US", {
                            month: "short", day: "numeric", year: "numeric",
                          })}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Detail Panel */}
        {selectedCustomer && (
          <div className="w-72 shrink-0 rounded-xl border border-slate-200 bg-white shadow-sm p-5 space-y-5 self-start sticky top-8">
            <div className="text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-indigo-100 text-lg font-bold text-indigo-600">
                {selectedCustomer.name.charAt(0).toUpperCase()}
              </div>
              <p className="mt-2 font-semibold text-slate-900">{selectedCustomer.name}</p>
              <p className="text-xs text-slate-500">{selectedCustomer.email}</p>
            </div>

            <div className="space-y-2">
              <h4 className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Device Info
              </h4>
              {(selectedCustomer.browser || selectedCustomer.os) && (
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <Monitor className="h-3.5 w-3.5 text-slate-400" />
                  {[selectedCustomer.browser, selectedCustomer.os].filter(Boolean).join(" · ")}
                </div>
              )}
              {(selectedCustomer.city || selectedCustomer.country) && (
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" />
                  {[selectedCustomer.city, selectedCustomer.country].filter(Boolean).join(", ")}
                </div>
              )}
              {selectedCustomer.ip_address && (
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <Globe className="h-3.5 w-3.5 text-slate-400" />
                  <span className="font-mono text-[11px]">{selectedCustomer.ip_address}</span>
                </div>
              )}
              {selectedCustomer.current_page && (
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                  <span className="truncate">{selectedCustomer.current_page}</span>
                </div>
              )}
              {!selectedCustomer.browser && !selectedCustomer.os && !selectedCustomer.ip_address && (
                <p className="text-xs text-slate-400 italic">No device data collected yet.</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg bg-slate-50 p-3 text-center">
                <p className="text-lg font-bold text-slate-900">{selectedCustomer.conversation_count}</p>
                <p className="text-[10px] text-slate-500">Conversations</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3 text-center">
                <p className="text-lg font-bold text-slate-900">{selectedCustomer.visit_count}</p>
                <p className="text-[10px] text-slate-500">Visits</p>
              </div>
            </div>

            <button
              onClick={() => { window.location.hash = "#conversations"; }}
              className="w-full rounded-lg bg-indigo-600 py-2 text-xs font-medium text-white hover:bg-indigo-700 transition-colors"
            >
              View Conversations
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
