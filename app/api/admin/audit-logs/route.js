import connectDB from "@/lib/db";
import { withApi, success } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import AuditLog from "@/models/AuditLog";

export const GET = withApi(async (request) => {
  await requireUser(request, ["admin"]);
  await connectDB();
  const logs = await AuditLog.find().populate("actorId", "name email").sort({ createdAt: -1 }).limit(200).lean();
  return success(logs);
});
