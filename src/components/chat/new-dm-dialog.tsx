"use client";

import { useState, useEffect } from "react";
import { X, Search } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/supabase/types";

interface NewDmDialogProps {
  currentUser: Profile;
  onClose: () => void;
  onCreated: (threadId: string) => void;
}

export default function NewDmDialog({
  currentUser,
  onClose,
  onCreated,
}: NewDmDialogProps) {
  const [staffMembers, setStaffMembers] = useState<Profile[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadStaff() {
      const supabase = createClient();
      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("company_id", currentUser.company_id)
        .neq("id", currentUser.id)
        .order("full_name");

      if (data) setStaffMembers(data);
      setLoading(false);
    }
    loadStaff();
  }, [currentUser.company_id, currentUser.id]);

  const filtered = staffMembers.filter(
    (s) =>
      s.full_name.toLowerCase().includes(search.toLowerCase()) ||
      s.email.toLowerCase().includes(search.toLowerCase())
  );

  const handleSelect = async (targetUser: Profile) => {
    if (creating) return;
    setCreating(true);
    setError("");

    try {
      const supabase = createClient();

      // Check if a thread already exists between these two users
      const { data: myThreads } = await supabase
        .from("internal_thread_members")
        .select("thread_id")
        .eq("user_id", currentUser.id);

      const { data: theirThreads } = await supabase
        .from("internal_thread_members")
        .select("thread_id")
        .eq("user_id", targetUser.id);

      const myThreadIds = new Set((myThreads ?? []).map((t) => t.thread_id));
      const commonThread = (theirThreads ?? []).find((t) =>
        myThreadIds.has(t.thread_id)
      );

      if (commonThread) {
        onCreated(commonThread.thread_id);
        return;
      }

      // Create new thread — generate ID client-side to avoid .select() RLS issue
      const threadId = crypto.randomUUID();

      const { error: insertErr } = await supabase
        .from("internal_threads")
        .insert({ id: threadId, company_id: currentUser.company_id });

      if (insertErr) {
        setError(insertErr.message);
        setCreating(false);
        return;
      }

      // Add both users as members
      const { error: memberErr } = await supabase
        .from("internal_thread_members")
        .insert([
          { thread_id: threadId, user_id: currentUser.id },
          { thread_id: threadId, user_id: targetUser.id },
        ]);

      if (memberErr) {
        setError(memberErr.message);
        setCreating(false);
        return;
      }

      onCreated(threadId);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      setCreating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="w-full max-w-md rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-900">
            New Direct Message
          </h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-6 py-4">
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search staff members..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              autoFocus
            />
          </div>

          {error && (
            <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
              {error}
            </p>
          )}

          <div className="max-h-64 overflow-y-auto">
            {loading ? (
              <p className="py-4 text-center text-sm text-slate-400">Loading...</p>
            ) : filtered.length === 0 ? (
              <p className="py-4 text-center text-sm text-slate-400">
                No staff members found.
              </p>
            ) : (
              filtered.map((member) => (
                <button
                  key={member.id}
                  onClick={() => handleSelect(member)}
                  disabled={creating}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-slate-50 disabled:opacity-50"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-100 text-xs font-semibold text-violet-700">
                    {(member.full_name ?? "")
                      .split(" ")
                      .filter(Boolean)
                      .map((n) => n[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase() || "?"}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {member.full_name}
                    </p>
                    <p className="text-xs text-slate-500">{member.email}</p>
                  </div>
                  <span className="ml-auto rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500">
                    {member.role}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
