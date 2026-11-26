import connectDB from "@/lib/db";
import { withApi, success, readJson } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { idSchema } from "@/lib/validation";
import Alert from "@/models/Alert";
import { z } from "zod";

export const GET = withApi(async (request) => {
  const user = await requireUser(request);
  const query = z.object({ unread: z.enum(["true", "false"]).optional() }).parse(Object.fromEntries(new URL(request.url).searchParams));
  const onlyUnread = query.unread === "true";
  await connectDB();
  const [items, unread] = await Promise.all([
    Alert.find({ userId: user._id, ...(onlyUnread ? { read: false } : {}) }).sort({ createdAt: -1 }).limit(50).lean(),
    Alert.countDocuments({ userId: user._id, read: false })
  ]);
  return success({ items, unread });
});

export const PATCH = withApi(async (request) => {
  const user = await requireUser(request);
  const body = await readJson(request, z.object({ id: idSchema.optional(), all: z.boolean().default(false) }).refine((value) => value.all || Boolean(value.id), { message: "Provide an alert id or set all to true" }));
  await connectDB();
  const filter = { userId: user._id };
  if (!body.all) filter._id = body.id;
  const result = await Alert.updateMany(filter, { $set: { read: true } });
  return success({ updated: result.modifiedCount });
});
