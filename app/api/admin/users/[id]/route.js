import connectDB from "@/lib/db";
import { withApi, success, readJson } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { HttpError } from "@/lib/errors";
import { idSchema } from "@/lib/validation";
import { writeAudit } from "@/lib/audit";
import User from "@/models/User";
import { z } from "zod";

export const PATCH = withApi(async (request, { params }) => {
  const admin = await requireUser(request, ["admin"]);
  const { id } = await params;
  idSchema.parse(id);
  const body = await readJson(request, z.object({ active: z.boolean() }));
  await connectDB();
  if (admin.id === id && !body.active) throw new HttpError(400, "You cannot deactivate your own account");
  const user = await User.findByIdAndUpdate(id, { active: body.active }, { new: true }).select("-passwordHash");
  if (!user) throw new HttpError(404, "User not found");
  await writeAudit(request, admin._id, body.active ? "user.activated" : "user.deactivated", "User", user._id);
  return success(user);
});
