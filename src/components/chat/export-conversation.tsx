"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function ExportConversation({
  conversationId,
  customerName,
}: {
  conversationId: string;
  customerName: string;
}) {
  const [exporting, setExporting] = useState(false);
  const supabase = createClient();

  async function handleExport() {
    setExporting(true);

    const { data: messages } = await supabase
      .from("messages")
      .select("*")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true });

    if (!messages || messages.length === 0) {
      setExporting(false);
      return;
    }

    // Get sender names
    const senderIds = [...new Set(messages.filter((m) => m.sender_id).map((m) => m.sender_id!))];
    const { data: profiles } = senderIds.length > 0
      ? await supabase.from("profiles").select("id, full_name").in("id", senderIds)
      : { data: [] };
    const nameMap = new Map(profiles?.map((p) => [p.id, p.full_name]) || []);

    // Build export text
    const lines: string[] = [
      `Conversation Export: ${customerName}`,
      `ID: ${conversationId}`,
      `Exported: ${new Date().toLocaleString()}`,
      `Total Messages: ${messages.length}`,
      "─".repeat(50),
      "",
    ];

    for (const msg of messages) {
      const time = new Date(msg.created_at).toLocaleString();
      const sender =
        msg.sender_type === "customer"
          ? customerName
          : nameMap.get(msg.sender_id!) || "Staff";
      const role = msg.sender_type === "customer" ? "Customer" : msg.sender_type === "admin" ? "Admin" : "Staff";

      lines.push(`[${time}] ${sender} (${role}):`);
      lines.push(msg.content);
      lines.push("");
    }

    // Download as .txt
    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `conversation-${customerName.replace(/\s+/g, "-").toLowerCase()}-${new Date().toISOString().split("T")[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setExporting(false);
  }

  return (
    <button
      onClick={handleExport}
      disabled={exporting}
      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors disabled:opacity-50"
      title="Export conversation"
    >
      <Download className="h-3.5 w-3.5" />
    </button>
  );
}
