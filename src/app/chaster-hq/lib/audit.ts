import { createAdminClient } from "@/lib/supabase/admin";

export async function logAudit(
  actorId: string | null,
  actorEmail: string,
  action: string,
  entityType: string,
  entityId: string | null,
  metadata: Record<string, unknown> = {}
) {
  const admin = createAdminClient();
  await admin.from("audit_logs").insert({
    actor_id: actorId,
    actor_email: actorEmail,
    action,
    entity_type: entityType,
    entity_id: entityId,
    metadata,
  });
}
