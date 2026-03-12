"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";

interface PresenceEntry {
  user_id: string;
  status: "online" | "away" | "offline";
  last_heartbeat: string;
  current_page: string | null;
}

const HEARTBEAT_INTERVAL = 30_000; // 30 seconds
const AWAY_THRESHOLD = 120_000; // 2 minutes

export function usePresence(userId: string, companyId: string) {
  const [presenceMap, setPresenceMap] = useState<Map<string, PresenceEntry>>(
    new Map()
  );
  const supabase = createClient();

  // Send heartbeat
  useEffect(() => {
    async function heartbeat() {
      await supabase.from("staff_presence").upsert(
        {
          user_id: userId,
          status: "online",
          last_heartbeat: new Date().toISOString(),
          current_page: typeof window !== "undefined" ? window.location.hash : null,
        },
        { onConflict: "user_id" }
      );
    }

    heartbeat();
    const interval = setInterval(heartbeat, HEARTBEAT_INTERVAL);

    // Mark offline on unmount
    return () => {
      clearInterval(interval);
      supabase
        .from("staff_presence")
        .update({ status: "offline" })
        .eq("user_id", userId)
        .then();
    };
  }, [userId]);

  // Fetch all presence for company
  useEffect(() => {
    async function loadPresence() {
      // Get all profiles in company
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id")
        .eq("company_id", companyId);

      if (!profiles) return;

      const ids = profiles.map((p) => p.id);
      const { data } = await supabase
        .from("staff_presence")
        .select("*")
        .in("user_id", ids);

      if (data) {
        const map = new Map<string, PresenceEntry>();
        data.forEach((entry) => {
          // Check if heartbeat is stale
          const lastBeat = new Date(entry.last_heartbeat).getTime();
          const isStale = Date.now() - lastBeat > AWAY_THRESHOLD;
          map.set(entry.user_id, {
            ...entry,
            status: isStale
              ? entry.status === "online"
                ? "away"
                : entry.status
              : entry.status,
          } as PresenceEntry);
        });
        setPresenceMap(map);
      }
    }

    loadPresence();
    const interval = setInterval(loadPresence, HEARTBEAT_INTERVAL);

    return () => clearInterval(interval);
  }, [companyId]);

  const getStatus = useCallback(
    (uid: string): "online" | "away" | "offline" => {
      return presenceMap.get(uid)?.status || "offline";
    },
    [presenceMap]
  );

  const onlineCount = Array.from(presenceMap.values()).filter(
    (p) => p.status === "online"
  ).length;

  return { presenceMap, getStatus, onlineCount };
}
