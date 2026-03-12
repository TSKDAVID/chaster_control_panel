import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

async function assertSuperAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");
  const { data: profile } = await supabase.from("profiles").select("role, email").eq("id", user.id).single();
  if (!profile) throw new Error("Unauthorized");
  const ownerEmail = process.env.SUPER_ADMIN_EMAIL;
  const ok = profile.role === "super-admin" || (ownerEmail && profile.email === ownerEmail);
  if (!ok) throw new Error("Forbidden");
}

export async function fetchCompaniesWithStats() {
  await assertSuperAdmin();
  const admin = createAdminClient();
  const { data: companies, error } = await admin.from("companies").select("*").order("created_at", { ascending: false });
  if (error || !companies) return { error: error?.message, companies: [] };

  const enriched = await Promise.all(
    companies.map(async (company) => {
      const [staffResult, messagesResult] = await Promise.all([
        admin.from("profiles").select("id", { count: "exact", head: true }).eq("company_id", company.id),
        admin.from("messages").select("id", { count: "exact", head: true }).in(
          "conversation_id",
          (await admin.from("conversations").select("id").eq("company_id", company.id)).data?.map((c) => c.id) ?? []
        ),
      ]);
      return { ...company, staff_count: staffResult.count ?? 0, message_count: messagesResult.count ?? 0 };
    })
  );
  return { companies: enriched };
}

export async function fetchPlatformStats() {
  await assertSuperAdmin();
  const admin = createAdminClient();
  const [companiesResult, profilesResult, messagesResult, recentCompanies] = await Promise.all([
    admin.from("companies").select("id", { count: "exact", head: true }),
    admin.from("profiles").select("id", { count: "exact", head: true }),
    admin.from("messages").select("id", { count: "exact", head: true }),
    admin.from("companies").select("*").order("created_at", { ascending: false }).limit(5),
  ]);
  return {
    totalCompanies: companiesResult.count ?? 0,
    totalUsers: profilesResult.count ?? 0,
    totalMessages: messagesResult.count ?? 0,
    recentCompanies: recentCompanies.data ?? [],
  };
}

export async function fetchCompanyDetail(companyId: string) {
  await assertSuperAdmin();
  const admin = createAdminClient();
  const [companyRes, staffRes, convsRes, widgetRes, cannedRes] = await Promise.all([
    admin.from("companies").select("*").eq("id", companyId).single(),
    admin.from("profiles").select("*").eq("company_id", companyId).order("created_at"),
    admin.from("conversations").select("*").eq("company_id", companyId).order("updated_at", { ascending: false }).limit(50),
    admin.from("widget_settings").select("*").eq("company_id", companyId).single(),
    admin.from("canned_responses").select("id", { count: "exact", head: true }).eq("company_id", companyId),
  ]);
  const msgCount = await admin.from("messages").select("id", { count: "exact", head: true }).in(
    "conversation_id", (convsRes.data ?? []).map((c) => c.id)
  );
  return {
    company: companyRes.data,
    staff: staffRes.data ?? [],
    conversations: convsRes.data ?? [],
    widgetSettings: widgetRes.data,
    cannedResponseCount: cannedRes.count ?? 0,
    totalMessages: msgCount.count ?? 0,
  };
}

export async function fetchConversationMessages(conversationId: string) {
  await assertSuperAdmin();
  const admin = createAdminClient();
  const [convRes, msgRes] = await Promise.all([
    admin.from("conversations").select("*").eq("id", conversationId).single(),
    admin.from("messages").select("*").eq("conversation_id", conversationId).order("created_at", { ascending: true }),
  ]);
  // Get sender names
  const senderIds = [...new Set((msgRes.data ?? []).map((m) => m.sender_id).filter(Boolean))] as string[];
  let senders: Record<string, string> = {};
  if (senderIds.length > 0) {
    const { data: profiles } = await admin.from("profiles").select("id, full_name").in("id", senderIds);
    senders = Object.fromEntries((profiles ?? []).map((p) => [p.id, p.full_name]));
  }
  return { conversation: convRes.data, messages: msgRes.data ?? [], senders };
}

export async function fetchAllUsers(search?: string) {
  await assertSuperAdmin();
  const admin = createAdminClient();
  let query = admin.from("profiles").select("*, companies(name)").order("created_at", { ascending: false }).limit(100);
  if (search) {
    query = query.or(`full_name.ilike.%${search}%,email.ilike.%${search}%`);
  }
  const { data } = await query;
  return data ?? [];
}

export async function fetchUserDetail(userId: string) {
  await assertSuperAdmin();
  const admin = createAdminClient();
  const [profileRes, convCountRes, msgCountRes] = await Promise.all([
    admin.from("profiles").select("*, companies(name)").eq("id", userId).single(),
    admin.from("conversations").select("id", { count: "exact", head: true }).eq("assigned_to", userId),
    admin.from("messages").select("id", { count: "exact", head: true }).eq("sender_id", userId),
  ]);
  const { data: auditLogs } = await admin.from("audit_logs").select("*").eq("entity_id", userId).order("created_at", { ascending: false }).limit(20);
  return {
    profile: profileRes.data,
    assignedConversations: convCountRes.count ?? 0,
    messagesSent: msgCountRes.count ?? 0,
    auditLogs: auditLogs ?? [],
  };
}

export async function fetchAuditLogs(limit = 50) {
  await assertSuperAdmin();
  const admin = createAdminClient();
  const { data } = await admin.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(limit);
  return data ?? [];
}

export async function fetchAnnouncements() {
  await assertSuperAdmin();
  const admin = createAdminClient();
  const { data } = await admin.from("system_announcements").select("*").order("created_at", { ascending: false });
  return data ?? [];
}

export async function fetchPlatformConfig() {
  await assertSuperAdmin();
  const admin = createAdminClient();
  const { data } = await admin.from("platform_config").select("*").order("key");
  return data ?? [];
}

export async function fetchGlobalConversations(search?: string) {
  await assertSuperAdmin();
  const admin = createAdminClient();
  let query = admin.from("conversations").select("*, companies(name)").order("updated_at", { ascending: false }).limit(100);
  if (search) {
    query = query.or(`customer_name.ilike.%${search}%,customer_email.ilike.%${search}%`);
  }
  const { data } = await query;
  return data ?? [];
}
