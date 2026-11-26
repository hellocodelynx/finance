import connectDB from "@/lib/db";
import { withApi, success } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import User from "@/models/User";
import { z } from "zod";

export const GET = withApi(async (request) => {
  await requireUser(request, ["admin"]);
  const query = z.object({ search: z.string().max(100).optional() }).parse(Object.fromEntries(new URL(request.url).searchParams));
  await connectDB();
  const escaped = query.search?.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const filter = escaped ? { $or: [{ name: { $regex: escaped, $options: "i" } }, { email: { $regex: escaped, $options: "i" } }] } : {};
  const users = await User.find(filter).select("-passwordHash").sort({ createdAt: -1 }).limit(200).lean();
  return success(users);
});
