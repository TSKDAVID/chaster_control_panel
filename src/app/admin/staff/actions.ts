"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { UserRole } from "@/lib/supabase/types";

async function getAdminContext() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("company_id, role")
    .eq("id", user.id)
    .single();

  if (!profile || profile.role !== "admin") return null;
  return { userId: user.id, companyId: profile.company_id };
}

export async function createStaffUser(formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const fullName = formData.get("full_name") as string;
  const role = formData.get("role") as UserRole;

  if (!email || !password || !fullName || !role) {
    return { error: "All fields are required." };
  }

  if (password.length < 6) {
    return { error: "Password must be at least 6 characters." };
  }

  const ctx = await getAdminContext();
  if (!ctx) return { error: "Unauthorized." };

  const admin = createAdminClient();

  const { data: newUser, error: createError } =
    await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });

  if (createError) return { error: createError.message };

  const { error: profileError } = await admin.from("profiles").insert({
    id: newUser.user.id,
    company_id: ctx.companyId,
    full_name: fullName,
    email,
    role,
  });

  if (profileError) {
    await admin.auth.admin.deleteUser(newUser.user.id);
    return { error: profileError.message };
  }

  revalidatePath("/dashboard");
  return { success: true };
}

export async function updateStaffRole(staffId: string, newRole: UserRole) {
  const ctx = await getAdminContext();
  if (!ctx) return { error: "Unauthorized." };

  if (staffId === ctx.userId) {
    return { error: "You cannot change your own role." };
  }

  const admin = createAdminClient();

  const { data: staff } = await admin
    .from("profiles")
    .select("company_id, role")
    .eq("id", staffId)
    .single();

  if (!staff || staff.company_id !== ctx.companyId) {
    return { error: "Staff member not found." };
  }

  if (staff.role === "super-admin") {
    return { error: "This account cannot be modified." };
  }

  const { error } = await admin
    .from("profiles")
    .update({ role: newRole })
    .eq("id", staffId);

  if (error) return { error: error.message };

  revalidatePath("/dashboard");
  return { success: true };
}

export async function deleteStaffMember(staffId: string) {
  const ctx = await getAdminContext();
  if (!ctx) return { error: "Unauthorized." };

  if (staffId === ctx.userId) {
    return { error: "You cannot delete yourself." };
  }

  const admin = createAdminClient();

  const { data: staff } = await admin
    .from("profiles")
    .select("company_id, role")
    .eq("id", staffId)
    .single();

  if (!staff || staff.company_id !== ctx.companyId) {
    return { error: "Staff member not found." };
  }

  if (staff.role === "super-admin") {
    return { error: "This account cannot be modified." };
  }

  const { error: profileErr } = await admin
    .from("profiles")
    .delete()
    .eq("id", staffId);

  if (profileErr) return { error: profileErr.message };

  const { error: authErr } = await admin.auth.admin.deleteUser(staffId);
  if (authErr) return { error: authErr.message };

  revalidatePath("/dashboard");
  return { success: true };
}
