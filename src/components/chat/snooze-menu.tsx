"use client";

import { useState, useEffect, useRef } from "react";
import { AlarmClock, Clock } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const SNOOZE_OPTIONS = [
  { label: "1 hour", ms: 60 * 60 * 1000 },
  { label: "4 hours", ms: 4 * 60 * 60 * 1000 },
  { label: "Tomorrow 9am", ms: 0 },
  { label: "1 day", ms: 24 * 60 * 60 * 1000 },
  { label: "3 days", ms: 3 * 24 * 60 * 60 * 1000 },
  { label: "1 week", ms: 7 * 24 * 60 * 60 * 1000 },
];

function getTomorrow9am(): Date {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(9, 0, 0, 0);
  return d;
}

export default function SnoozeMenu({
  conversationId,
  currentUserId,
  snoozedUntil,
  onSnoozeChange,
}: {
  conversationId: string;
  currentUserId: string;
  snoozedUntil: string | null;
  onSnoozeChange?: (until: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const supabase = createClient();

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const isSnoozed = snoozedUntil && new Date(snoozedUntil) > new Date();

  async function handleSnooze(option: (typeof SNOOZE_OPTIONS)[number]) {
    setLoading(true);
    const until =
      option.ms === 0
        ? getTomorrow9am().toISOString()
        : new Date(Date.now() + option.ms).toISOString();

    await supabase
      .from("conversations")
      .update({ snoozed_until: until, snoozed_by: currentUserId })
      .eq("id", conversationId);

    onSnoozeChange?.(until);
    setOpen(false);
    setLoading(false);
  }

  async function handleUnsnooze() {
    setLoading(true);
    await supabase
      .from("conversations")
      .update({ snoozed_until: null, snoozed_by: null })
      .eq("id", conversationId);
    onSnoozeChange?.(null);
    setOpen(false);
    setLoading(false);
  }

  function formatSnoozeTime(dateStr: string) {
    const d = new Date(dateStr);
    const diff = d.getTime() - Date.now();
    if (diff <= 0) return "Waking up...";
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    if (hours > 24) return `${Math.floor(hours / 24)}d ${hours % 24}h`;
    if (hours > 0) return `${hours}h ${mins}m`;
    return `${mins}m`;
  }

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
          isSnoozed
            ? "bg-violet-100 text-violet-700 ring-1 ring-violet-200"
            : "text-slate-500 hover:bg-slate-100 hover:text-slate-700"
        }`}
        title={isSnoozed ? `Snoozed — wakes in ${formatSnoozeTime(snoozedUntil!)}` : "Snooze conversation"}
      >
        {isSnoozed ? (
          <>
            <AlarmClock className="h-3.5 w-3.5" />
            {formatSnoozeTime(snoozedUntil!)}
          </>
        ) : (
          <Clock className="h-3.5 w-3.5" />
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-1 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
          {isSnoozed ? (
            <button
              onClick={handleUnsnooze}
              disabled={loading}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-red-600 hover:bg-red-50 transition-colors"
            >
              <AlarmClock className="h-3.5 w-3.5" />
              Unsnooze now
            </button>
          ) : (
            <>
              <p className="px-3 py-1 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                Snooze for
              </p>
              {SNOOZE_OPTIONS.map((opt) => (
                <button
                  key={opt.label}
                  onClick={() => handleSnooze(opt)}
                  disabled={loading}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 transition-colors"
                >
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  {opt.label}
                </button>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}
