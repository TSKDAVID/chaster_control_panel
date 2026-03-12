"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  Shield,
  Building2,
  BarChart3,
  CreditCard,
  LogOut,
  Users,
  MessageSquare,
  Megaphone,
  ScrollText,
  Settings,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

const navItems = [
  { label: "Companies", href: "/chaster-hq/companies", icon: Building2 },
  { label: "Users", href: "/chaster-hq/users", icon: Users },
  { label: "Conversations", href: "/chaster-hq/conversations", icon: MessageSquare },
  { label: "System Stats", href: "/chaster-hq/stats", icon: BarChart3 },
  { label: "Announcements", href: "/chaster-hq/announcements", icon: Megaphone },
  { label: "Audit Log", href: "/chaster-hq/audit", icon: ScrollText },
  { label: "Config", href: "/chaster-hq/config", icon: Settings },
  { label: "Billing", href: "/chaster-hq/billing", icon: CreditCard },
];

export default function HqSidebar() {
  const pathname = usePathname();
  const router = useRouter();

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
  }

  return (
    <aside className="flex h-screen w-64 flex-col bg-hq-sidebar border-r border-hq-border shrink-0">
      <div className="flex items-center gap-3 px-5 py-6 border-b border-hq-border">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-hq-crimson">
          <Shield className="h-5 w-5 text-white" />
        </div>
        <div>
          <h1 className="text-base font-bold text-white tracking-tight">Chaster HQ</h1>
          <p className="text-[11px] text-red-400/70 font-medium uppercase tracking-widest">Super Admin</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-hq-sidebar-active text-hq-crimson"
                  : "text-neutral-400 hover:bg-hq-sidebar-hover hover:text-neutral-200"
              }`}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-hq-border p-3">
        <Link
          href="/dashboard"
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-neutral-500 transition-colors hover:bg-hq-sidebar-hover hover:text-neutral-300 mb-1"
        >
          Back to Dashboard
        </Link>
        <button
          onClick={handleSignOut}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-neutral-500 transition-colors hover:bg-hq-sidebar-hover hover:text-neutral-300"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          Sign Out
        </button>
      </div>
    </aside>
  );
}
