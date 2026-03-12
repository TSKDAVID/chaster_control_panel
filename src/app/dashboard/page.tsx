import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import UnifiedDashboard from "@/components/unified-dashboard";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile) redirect("/setup-profile");

  const { data: conversations } = await supabase
    .from("conversations")
    .select("*")
    .eq("company_id", profile.company_id)
    .order("updated_at", { ascending: false });

  return (
    <UnifiedDashboard
      profile={profile}
      initialConversations={conversations ?? []}
    />
  );
}
