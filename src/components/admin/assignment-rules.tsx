"use client";

import { useEffect, useState } from "react";
import {
  Loader2,
  Save,
  Users,
  RotateCw,
  Scale,
  Hand,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/supabase/types";

type AssignmentMode = "manual" | "round_robin" | "least_busy";

const MODES: {
  id: AssignmentMode;
  label: string;
  description: string;
  icon: typeof Hand;
}[] = [
  {
    id: "manual",
    label: "Manual Assignment",
    description:
      "New conversations are unassigned. Staff must claim or admins assign conversations manually.",
    icon: Hand,
  },
  {
    id: "round_robin",
    label: "Round Robin",
    description:
      "New conversations are automatically assigned to the next available staff member in rotation.",
    icon: RotateCw,
  },
  {
    id: "least_busy",
    label: "Least Busy",
    description:
      "New conversations are automatically assigned to the staff member with the fewest open conversations.",
    icon: Scale,
  },
];

export default function AssignmentRules({
  profile,
}: {
  profile: Profile;
}) {
  const [mode, setMode] = useState<AssignmentMode>("manual");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [staffStats, setStaffStats] = useState<
    { name: string; open_count: number }[]
  >([]);
  const supabase = createClient();

  useEffect(() => {
    async function load() {
      const { data: company } = await supabase
        .from("companies")
        .select("assignment_mode")
        .eq("id", profile.company_id)
        .single();

      if (company?.assignment_mode) {
        setMode(company.assignment_mode as AssignmentMode);
      }

      // Load staff assignment stats
      const { data: staff } = await supabase
        .from("profiles")
        .select("id, full_name")
        .eq("company_id", profile.company_id)
        .in("role", ["admin", "staff"]);

      if (staff) {
        const stats = await Promise.all(
          staff.map(async (s) => {
            const { count } = await supabase
              .from("conversations")
              .select("id", { count: "exact", head: true })
              .eq("company_id", profile.company_id)
              .eq("status", "open")
              .eq("assigned_to", s.id);
            return { name: s.full_name, open_count: count ?? 0 };
          })
        );
        setStaffStats(stats.sort((a, b) => b.open_count - a.open_count));
      }

      setLoading(false);
    }
    load();
  }, [profile.company_id]);

  async function handleSave() {
    setSaving(true);
    await supabase
      .from("companies")
      .update({ assignment_mode: mode })
      .eq("id", profile.company_id);
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm p-8">
        <div className="flex items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-3 border-b border-slate-200 px-6 py-4">
          <Users className="h-5 w-5 text-slate-400" />
          <div>
            <h2 className="font-semibold text-slate-900">
              Auto-Assignment Rules
            </h2>
            <p className="text-xs text-slate-500">
              Control how new conversations are assigned to your team
            </p>
          </div>
        </div>

        <div className="px-6 py-5 space-y-3">
          {MODES.map(({ id, label, description, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setMode(id)}
              className={`flex w-full items-start gap-4 rounded-xl border-2 p-4 text-left transition-colors ${
                mode === id
                  ? "border-indigo-500 bg-indigo-50/50"
                  : "border-slate-200 hover:border-slate-300 bg-white"
              }`}
            >
              <div
                className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                  mode === id
                    ? "bg-indigo-100 text-indigo-600"
                    : "bg-slate-100 text-slate-400"
                }`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <p
                  className={`text-sm font-semibold ${
                    mode === id ? "text-indigo-900" : "text-slate-900"
                  }`}
                >
                  {label}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">{description}</p>
              </div>
              <div className="ml-auto mt-1 shrink-0">
                <div
                  className={`h-5 w-5 rounded-full border-2 ${
                    mode === id
                      ? "border-indigo-600 bg-indigo-600"
                      : "border-slate-300"
                  }`}
                >
                  {mode === id && (
                    <div className="flex h-full items-center justify-center">
                      <div className="h-2 w-2 rounded-full bg-white" />
                    </div>
                  )}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Current workload distribution */}
      {staffStats.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center gap-3 border-b border-slate-200 px-6 py-4">
            <Scale className="h-5 w-5 text-slate-400" />
            <h2 className="font-semibold text-slate-900">
              Current Workload
            </h2>
          </div>
          <div className="px-6 py-4 space-y-2">
            {staffStats.map((s) => {
              const max = Math.max(...staffStats.map((x) => x.open_count), 1);
              const pct = (s.open_count / max) * 100;
              return (
                <div key={s.name} className="flex items-center gap-3">
                  <span className="w-32 truncate text-sm font-medium text-slate-700">
                    {s.name}
                  </span>
                  <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-indigo-500 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-xs font-medium text-slate-500 w-16 text-right">
                    {s.open_count} open
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <button
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-700 disabled:opacity-50"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {saved ? "Saved!" : saving ? "Saving..." : "Save Changes"}
        </button>
      </div>
    </div>
  );
}
