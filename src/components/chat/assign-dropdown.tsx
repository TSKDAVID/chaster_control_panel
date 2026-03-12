"use client";

import { useEffect, useState, useRef } from "react";
import { UserPlus, Check, ChevronDown } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/supabase/types";

interface AssignDropdownProps {
  conversationId: string;
  companyId: string;
  currentAssignedTo: string | null;
}

export default function AssignDropdown({
  conversationId,
  companyId,
  currentAssignedTo,
}: AssignDropdownProps) {
  const [open, setOpen] = useState(false);
  const [staff, setStaff] = useState<Profile[]>([]);
  const [assignedTo, setAssignedTo] = useState(currentAssignedTo);
  const [loading, setLoading] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function loadStaff() {
      const supabase = createClient();
      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("company_id", companyId)
        .order("full_name");
      if (data) setStaff(data);
    }
    loadStaff();
  }, [companyId]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  async function handleAssign(staffId: string | null) {
    setLoading(true);
    const supabase = createClient();
    await supabase
      .from("conversations")
      .update({
        assigned_to: staffId,
        updated_at: new Date().toISOString(),
      })
      .eq("id", conversationId);
    setAssignedTo(staffId);
    setOpen(false);
    setLoading(false);
  }

  const assignedName = staff.find((s) => s.id === assignedTo)?.full_name;

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        disabled={loading}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-50"
      >
        <UserPlus className="h-3.5 w-3.5" />
        {assignedName || "Assign"}
        <ChevronDown className="h-3 w-3" />
      </button>

      {open && (
        <div className="absolute right-0 top-9 z-30 w-52 rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
          <button
            onClick={() => handleAssign(null)}
            className="flex w-full items-center justify-between px-3 py-2 text-sm text-slate-500 hover:bg-slate-50"
          >
            Unassigned
            {!assignedTo && <Check className="h-3.5 w-3.5 text-indigo-600" />}
          </button>
          <div className="my-1 border-t border-slate-100" />
          {staff.map((member) => (
            <button
              key={member.id}
              onClick={() => handleAssign(member.id)}
              className="flex w-full items-center justify-between px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
            >
              <span className="flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-50 text-[10px] font-semibold text-indigo-600">
                  {member.full_name.charAt(0).toUpperCase()}
                </span>
                {member.full_name}
              </span>
              {assignedTo === member.id && (
                <Check className="h-3.5 w-3.5 text-indigo-600" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
