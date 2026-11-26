import AuditLog from "@/models/AuditLog";

export async function writeAudit(request, actorId, action, targetType, targetId = null, details = {}) {
  await AuditLog.create({
    actorId,
    action,
    targetType,
    targetId,
    details,
    ip: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || ""
  });
}
