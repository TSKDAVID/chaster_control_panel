"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { logAudit } from "./lib/audit";
import type { UserRole } from "@/lib/supabase/types";

async function getSuperAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, email")
    .eq("id", user.id)
    .single();
  if (!profile) throw new Error("Unauthorized");

  const ownerEmail = process.env.SUPER_ADMIN_EMAIL;
  const isSuperAdmin =
    profile.role === "super-admin" ||
    (ownerEmail && profile.email === ownerEmail);
  if (!isSuperAdmin) throw new Error("Forbidden");

  return { id: user.id, email: profile.email };
}

// --- Company Actions ---

export async function toggleCompanyActive(companyId: string, isActive: boolean) {
  const actor = await getSuperAdmin();
  const admin = createAdminClient();

  const { error } = await admin
    .from("companies")
    .update({ is_active: isActive })
    .eq("id", companyId);
  if (error) return { error: error.message };

  await logAudit(actor.id, actor.email, isActive ? "company.reactivated" : "company.suspended", "company", companyId);
  revalidatePath("/chaster-hq");
  return { success: true };
}

// --- User Actions ---

export async function suspendUser(userId: string) {
  const actor = await getSuperAdmin();
  const admin = createAdminClient();

  const { data: target } = await admin.from("profiles").select("role, email").eq("id", userId).single();
  if (!target) return { error: "User not found." };
  if (target.role === "super-admin") return { error: "Cannot suspend a super-admin." };

  const { error } = await admin.from("profiles").update({
    is_suspended: true,
    suspended_at: new Date().toISOString(),
    suspended_by: actor.id,
  }).eq("id", userId);
  if (error) return { error: error.message };

  await logAudit(actor.id, actor.email, "user.suspended", "profile", userId, { email: target.email });
  revalidatePath("/chaster-hq");
  return { success: true };
}

export async function unsuspendUser(userId: string) {
  const actor = await getSuperAdmin();
  const admin = createAdminClient();

  const { error } = await admin.from("profiles").update({
    is_suspended: false,
    suspended_at: null,
    suspended_by: null,
  }).eq("id", userId);
  if (error) return { error: error.message };

  await logAudit(actor.id, actor.email, "user.unsuspended", "profile", userId);
  revalidatePath("/chaster-hq");
  return { success: true };
}

export async function hqUpdateUserRole(userId: string, newRole: UserRole) {
  const actor = await getSuperAdmin();
  const admin = createAdminClient();

  const { data: target } = await admin.from("profiles").select("role, email").eq("id", userId).single();
  if (!target) return { error: "User not found." };
  if (target.role === "super-admin") return { error: "Cannot modify a super-admin." };

  const { error } = await admin.from("profiles").update({ role: newRole }).eq("id", userId);
  if (error) return { error: error.message };

  await logAudit(actor.id, actor.email, "user.role_changed", "profile", userId, { from: target.role, to: newRole, email: target.email });
  revalidatePath("/chaster-hq");
  return { success: true };
}

export async function hqUpdateUser(userId: string, data: { full_name?: string; email?: string; role?: UserRole }) {
  const actor = await getSuperAdmin();
  const admin = createAdminClient();

  const { data: target } = await admin.from("profiles").select("role").eq("id", userId).single();
  if (!target) return { error: "User not found." };
  if (target.role === "super-admin" && userId !== actor.id) return { error: "Cannot modify a super-admin." };

  const { error } = await admin.from("profiles").update(data).eq("id", userId);
  if (error) return { error: error.message };

  await logAudit(actor.id, actor.email, "user.updated", "profile", userId, data);
  revalidatePath("/chaster-hq");
  return { success: true };
}

export async function hqDeleteUser(userId: string) {
  const actor = await getSuperAdmin();
  const admin = createAdminClient();

  const { data: target } = await admin.from("profiles").select("role, email").eq("id", userId).single();
  if (!target) return { error: "User not found." };
  if (target.role === "super-admin") return { error: "Cannot delete a super-admin." };

  await admin.from("profiles").delete().eq("id", userId);
  await admin.auth.admin.deleteUser(userId);

  await logAudit(actor.id, actor.email, "user.deleted", "profile", userId, { email: target.email });
  revalidatePath("/chaster-hq");
  return { success: true };
}

// --- Announcements ---

export async function createAnnouncement(data: { title: string; content: string; companyId: string | null; expiresAt: string | null }) {
  const actor = await getSuperAdmin();
  const admin = createAdminClient();

  const { error } = await admin.from("system_announcements").insert({
    title: data.title,
    content: data.content,
    company_id: data.companyId,
    created_by: actor.id,
    expires_at: data.expiresAt,
  });
  if (error) return { error: error.message };

  await logAudit(actor.id, actor.email, "announcement.created", "announcement", null, { title: data.title });
  revalidatePath("/chaster-hq/announcements");
  return { success: true };
}

export async function deleteAnnouncement(id: string) {
  const actor = await getSuperAdmin();
  const admin = createAdminClient();

  await admin.from("system_announcements").update({ is_active: false }).eq("id", id);
  await logAudit(actor.id, actor.email, "announcement.deleted", "announcement", id);
  revalidatePath("/chaster-hq/announcements");
  return { success: true };
}

// --- Platform Config ---

export async function updatePlatformConfig(key: string, value: unknown) {
  const actor = await getSuperAdmin();
  const admin = createAdminClient();

  const { error } = await admin.from("platform_config").upsert({
    key,
    value: value as never,
    updated_by: actor.id,
    updated_at: new Date().toISOString(),
  }, { onConflict: "key" });
  if (error) return { error: error.message };

  await logAudit(actor.id, actor.email, "config.updated", "platform_config", null, { key, value });
  revalidatePath("/chaster-hq/config");
  return { success: true };
}
