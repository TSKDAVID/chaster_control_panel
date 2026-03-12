"use client";

import { useEffect, useState } from "react";
import { Clock, Save, Loader2, ToggleLeft, ToggleRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/supabase/types";

interface HourEntry {
  id?: string;
  day_of_week: number;
  is_open: boolean;
  open_time: string;
  close_time: string;
}

const DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const TIMEZONES = [
  "UTC",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Paris",
  "Europe/Berlin",
  "Asia/Tokyo",
  "Asia/Shanghai",
  "Asia/Kolkata",
  "Asia/Dubai",
  "Australia/Sydney",
  "Pacific/Auckland",
];

export default function BusinessHoursManager({
  profile,
}: {
  profile: Profile;
}) {
  const [hours, setHours] = useState<HourEntry[]>([]);
  const [autoReplyEnabled, setAutoReplyEnabled] = useState(false);
  const [autoReplyMessage, setAutoReplyMessage] = useState("");
  const [timezone, setTimezone] = useState("UTC");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    async function load() {
      // Load company settings
      const { data: company } = await supabase
        .from("companies")
        .select("auto_reply_enabled, auto_reply_message, timezone")
        .eq("id", profile.company_id)
        .single();

      if (company) {
        setAutoReplyEnabled(company.auto_reply_enabled ?? false);
        setAutoReplyMessage(
          company.auto_reply_message ??
            "Thanks for reaching out! We're currently outside business hours. We'll get back to you as soon as we're back."
        );
        setTimezone(company.timezone ?? "UTC");
      }

      // Load business hours
      const { data: hoursData } = await supabase
        .from("business_hours")
        .select("*")
        .eq("company_id", profile.company_id)
        .order("day_of_week");

      if (hoursData && hoursData.length > 0) {
        setHours(hoursData);
      } else {
        // Default hours
        setHours(
          DAYS.map((_, i) => ({
            day_of_week: i,
            is_open: i >= 1 && i <= 5,
            open_time: "09:00",
            close_time: "17:00",
          }))
        );
      }
      setLoading(false);
    }
    load();
  }, [profile.company_id]);

  function updateHour(dayIndex: number, field: keyof HourEntry, value: unknown) {
    setHours((prev) =>
      prev.map((h) =>
        h.day_of_week === dayIndex ? { ...h, [field]: value } : h
      )
    );
  }

  async function handleSave() {
    setSaving(true);

    // Save company settings
    await supabase
      .from("companies")
      .update({
        auto_reply_enabled: autoReplyEnabled,
        auto_reply_message: autoReplyMessage,
        timezone,
      })
      .eq("id", profile.company_id);

    // Upsert business hours
    for (const h of hours) {
      await supabase.from("business_hours").upsert(
        {
          company_id: profile.company_id,
          day_of_week: h.day_of_week,
          is_open: h.is_open,
          open_time: h.open_time,
          close_time: h.close_time,
        },
        { onConflict: "company_id,day_of_week" }
      );
    }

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
      {/* Business Hours */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-3 border-b border-slate-200 px-6 py-4">
          <Clock className="h-5 w-5 text-slate-400" />
          <div>
            <h2 className="font-semibold text-slate-900">Business Hours</h2>
            <p className="text-xs text-slate-500">
              Set when your team is available to respond
            </p>
          </div>
        </div>

        <div className="px-6 py-5 space-y-4">
          {/* Timezone */}
          <div className="flex items-center gap-4">
            <label className="text-sm font-medium text-slate-700 w-24">
              Timezone
            </label>
            <select
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
            >
              {TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz.replace(/_/g, " ")}
                </option>
              ))}
            </select>
          </div>

          {/* Days */}
          <div className="space-y-2">
            {hours.map((h) => (
              <div
                key={h.day_of_week}
                className={`flex items-center gap-4 rounded-lg border px-4 py-3 transition-colors ${
                  h.is_open
                    ? "border-slate-200 bg-white"
                    : "border-slate-100 bg-slate-50"
                }`}
              >
                <button
                  onClick={() =>
                    updateHour(h.day_of_week, "is_open", !h.is_open)
                  }
                  className="shrink-0"
                >
                  {h.is_open ? (
                    <ToggleRight className="h-6 w-6 text-indigo-600" />
                  ) : (
                    <ToggleLeft className="h-6 w-6 text-slate-300" />
                  )}
                </button>

                <span
                  className={`w-24 text-sm font-medium ${
                    h.is_open ? "text-slate-900" : "text-slate-400"
                  }`}
                >
                  {DAYS[h.day_of_week]}
                </span>

                {h.is_open ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="time"
                      value={h.open_time}
                      onChange={(e) =>
                        updateHour(h.day_of_week, "open_time", e.target.value)
                      }
                      className="rounded border border-slate-200 px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
                    />
                    <span className="text-xs text-slate-400">to</span>
                    <input
                      type="time"
                      value={h.close_time}
                      onChange={(e) =>
                        updateHour(h.day_of_week, "close_time", e.target.value)
                      }
                      className="rounded border border-slate-200 px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
                    />
                  </div>
                ) : (
                  <span className="text-xs text-slate-400">Closed</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Auto-Reply */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="font-semibold text-slate-900">
              Off-Hours Auto-Reply
            </h2>
            <p className="text-xs text-slate-500">
              Automatically respond when customers message outside business
              hours
            </p>
          </div>
          <button
            onClick={() => setAutoReplyEnabled(!autoReplyEnabled)}
            className="shrink-0"
          >
            {autoReplyEnabled ? (
              <ToggleRight className="h-7 w-7 text-indigo-600" />
            ) : (
              <ToggleLeft className="h-7 w-7 text-slate-300" />
            )}
          </button>
        </div>

        {autoReplyEnabled && (
          <div className="px-6 py-5">
            <label className="block text-xs font-medium text-slate-600 mb-2">
              Auto-reply message
            </label>
            <textarea
              value={autoReplyMessage}
              onChange={(e) => setAutoReplyMessage(e.target.value)}
              rows={3}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 resize-none"
              placeholder="Message to send outside business hours..."
            />
          </div>
        )}
      </div>

      {/* Save */}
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
