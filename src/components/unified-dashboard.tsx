"use client";

import { useState, useEffect, useCallback } from "react";
import type { Conversation, Profile } from "@/lib/supabase/types";
import { useUnreadCounts } from "@/hooks/use-unread-counts";
import { usePresence } from "@/hooks/use-presence";
import DashboardSidebar from "./dashboard-sidebar";
import ChatDashboard from "./chat/chat-dashboard";
import AnalyticsPanel from "./admin/analytics-panel";
import StaffPanel from "./admin/staff-panel";
import ConversationsPanel from "./admin/conversations-panel";
import SettingsPanel from "./admin/settings-panel";
import WidgetPanel from "./admin/widget-panel";
import CustomersPanel from "./admin/customers-panel";
import InternalChatPanel from "./chat/internal-chat-panel";
import CommandPalette from "./command-palette";
import QuickStatsBar from "./quick-stats-bar";

interface UnifiedDashboardProps {
  profile: Profile;
  initialConversations: Conversation[];
}

export default function UnifiedDashboard({
  profile,
  initialConversations,
}: UnifiedDashboardProps) {
  const validTabs = ["chat", "team-chat", "overview", "staff", "conversations", "customers", "widget", "settings"];

  const [activeTab, setActiveTab] = useState("chat");
  const unreadCounts = useUnreadCounts(profile.id, profile.company_id);
  const { getStatus, onlineCount } = usePresence(profile.id, profile.company_id);

  const handleTabChange = useCallback((tab: string) => {
    setActiveTab(tab);
    window.location.hash = tab;
  }, []);

  // On mount, read hash and sync tab (avoids hydration mismatch)
  useEffect(() => {
    const hash = window.location.hash.replace("#", "");
    if (validTabs.includes(hash) && hash !== "chat") {
      setActiveTab(hash);
    }

    const onHashChange = () => {
      const h = window.location.hash.replace("#", "");
      if (validTabs.includes(h)) {
        setActiveTab(h);
      }
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const handleViewConversation = (conversationId: string) => {
    handleTabChange("chat");
    // Small delay to let the chat tab mount, then we'll select the conversation
    setTimeout(() => {
      window.dispatchEvent(
        new CustomEvent("select-conversation", {
          detail: { conversationId },
        })
      );
    }, 100);
  };

  return (
    <div className="flex h-screen overflow-hidden">
      <CommandPalette companyId={profile.company_id} />
      <DashboardSidebar
        profile={profile}
        activeTab={activeTab}
        onTabChange={handleTabChange}
        unreadChat={unreadCounts.chat}
        unreadTeamChat={unreadCounts.teamChat}
        myStatus={getStatus(profile.id)}
      />
      <main className="flex-1 overflow-y-auto bg-[#f8fafc]">
        {profile.role === "admin" && (
          <QuickStatsBar companyId={profile.company_id} onlineStaff={onlineCount} />
        )}
        {activeTab === "chat" && (
          <div className="h-full overflow-hidden">
            <ChatDashboard
              initialConversations={initialConversations}
              currentUser={profile}
            />
          </div>
        )}
        {activeTab === "team-chat" && (
          <div className="h-full overflow-hidden">
            <InternalChatPanel currentUser={profile} />
          </div>
        )}
        {activeTab === "overview" && <AnalyticsPanel profile={profile} />}
        {activeTab === "staff" && <StaffPanel profile={profile} getStatus={getStatus} />}
        {activeTab === "conversations" && (
          <ConversationsPanel
            profile={profile}
            onViewConversation={handleViewConversation}
          />
        )}
        {activeTab === "settings" && <SettingsPanel profile={profile} />}
        {activeTab === "customers" && <CustomersPanel profile={profile} />}
        {activeTab === "widget" && <WidgetPanel profile={profile} />}
      </main>
    </div>
  );
}
