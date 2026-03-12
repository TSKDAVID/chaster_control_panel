"use client";

import { useState, useRef, useEffect } from "react";
import { Flag, ChevronDown } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Priority = "low" | "normal" | "high" | "urgent";

const priorityConfig: Record<
  Priority,
  { label: string; color: string; dotColor: string }
> = {
  low: {
    label: "Low",
    color: "text-slate-500 bg-slate-50",
    dotColor: "bg-slate-400",
  },
  normal: {
    label: "Normal",
    color: "text-blue-600 bg-blue-50",
    dotColor: "bg-blue-500",
  },
  high: {
    label: "High",
    color: "text-amber-600 bg-amber-50",
    dotColor: "bg-amber-500",
  },
  urgent: {
    label: "Urgent",
    color: "text-red-600 bg-red-50",
    dotColor: "bg-red-500",
  },
};

interface PriorityBadgeProps {
  conversationId: string;
  initialPriority: Priority;
}

export default function PriorityBadge({
  conversationId,
  initialPriority,
}: PriorityBadgeProps) {
  const [priority, setPriority] = useState<Priority>(initialPriority || "normal");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  async function handleChange(p: Priority) {
    setPriority(p);
    setOpen(false);
    const supabase = createClient();
    await supabase
      .from("conversations")
      .update({ priority: p, updated_at: new Date().toISOString() })
      .eq("id", conversationId);
  }

  const config = priorityConfig[priority];

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${config.color}`}
      >
        <Flag className="h-3 w-3" />
        {config.label}
        <ChevronDown className="h-3 w-3" />
      </button>

      {open && (
        <div className="absolute right-0 top-9 z-30 w-36 rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
          {(Object.keys(priorityConfig) as Priority[]).map((p) => (
            <button
              key={p}
              onClick={() => handleChange(p)}
              className="flex w-full items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
            >
              <span
                className={`h-2 w-2 rounded-full ${priorityConfig[p].dotColor}`}
              />
              {priorityConfig[p].label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
