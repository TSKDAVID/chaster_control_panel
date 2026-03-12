"use client";

import { useRouter } from "next/navigation";
import {
  MessageSquare,
  LayoutDashboard,
  Users,
  MessagesSquare,
  Settings,
  LogOut,
  UserCircle,
  Code2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/supabase/types";
import NotificationCenter from "./notification-center";
import PresenceDot from "./presence-dot";

interface DashboardSidebarProps {
  profile: Profile;
  activeTab: string;
  onTabChange: (tab: string) => void;
  unreadChat?: number;
  unreadTeamChat?: number;
  myStatus?: "online" | "away" | "offline";
}

function Badge({ count }: { count: number }) {
  if (count <= 0) return null;
  const label = count > 99 ? "99+" : String(count);
  return (
    <span className="ml-auto flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-500 px-1.5 text-[11px] font-semibold leading-none text-white">
      {label}
    </span>
  );
}

export default function DashboardSidebar({
  profile,
  activeTab,
  onTabChange,
  unreadChat = 0,
  unreadTeamChat = 0,
  myStatus = "offline",
}: DashboardSidebarProps) {
  const router = useRouter();

  const adminTabs = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "staff", label: "Staff", icon: Users },
    { id: "conversations", label: "All Conversations", icon: MessagesSquare },
    { id: "customers", label: "Customers", icon: UserCircle },
    { id: "widget", label: "Chat Widget", icon: Code2 },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
  };

  return (
    <aside className="flex h-screen w-64 flex-col bg-slate-950/80 backdrop-blur-md text-white">
      {/* Logo */}
      <div className="flex items-center gap-2.5 border-b border-white/10 px-6 py-5">
        <MessageSquare className="h-6 w-6 text-indigo-400" />
        <span className="text-lg font-semibold tracking-tight">Chaster</span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Support
        </p>

        <button
          onClick={() => onTabChange("chat")}
          className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
            activeTab === "chat"
              ? "bg-white/10 text-white"
              : "text-slate-400 hover:bg-white/5 hover:text-white"
          }`}
        >
          <MessageSquare className="h-[18px] w-[18px] shrink-0" />
          Chat
          <Badge count={unreadChat} />
        </button>

        <button
          onClick={() => onTabChange("team-chat")}
          className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
            activeTab === "team-chat"
              ? "bg-white/10 text-white"
              : "text-slate-400 hover:bg-white/5 hover:text-white"
          }`}
        >
          <Users className="h-[18px] w-[18px] shrink-0" />
          Team Chat
          <Badge count={unreadTeamChat} />
        </button>

        {profile.role === "admin" && (
          <>
            <p className="mb-2 mt-6 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Admin
            </p>
            {adminTabs.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => onTabChange(id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  activeTab === id
                    ? "bg-white/10 text-white"
                    : "text-slate-400 hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                {label}
              </button>
            ))}
          </>
        )}
      </nav>

      {/* Notifications & User info */}
      <div className="border-t border-white/10 px-4 py-4 space-y-3">
        <div className="flex items-center gap-2">
          <NotificationCenter companyId={profile.company_id} />
          <span className="text-xs text-slate-500">Notifications</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-xs font-semibold uppercase">
              {(profile.full_name ?? "")
                .split(" ")
                .filter(Boolean)
                .map((n) => n[0])
                .join("")
                .slice(0, 2) || "?"}
            </div>
            <span className="absolute -bottom-0.5 -right-0.5">
              <PresenceDot status={myStatus} />
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{profile.full_name}</p>
            <p className="truncate text-xs text-slate-400">{profile.email}</p>
          </div>
          <button
            onClick={handleSignOut}
            className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-white/5 hover:text-white"
            title="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
