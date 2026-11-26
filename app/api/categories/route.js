import connectDB from "@/lib/db";
import { withApi, success, readJson } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { z } from "zod";
import { HttpError } from "@/lib/errors";
import Category from "@/models/Category";

const schema = z.object({
  name: z.string().trim().min(2).max(50),
  type: z.enum(["income", "expense", "both"]).default("expense"),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#6366f1")
});

export const GET = withApi(async (request) => {
  const user = await requireUser(request);
  await connectDB();
  const categories = await Category.find({ $or: [{ userId: null }, { userId: user._id }] }).sort({ name: 1 }).lean();
  return success(categories);
});

export const POST = withApi(async (request) => {
  const user = await requireUser(request, ["user", "admin"]);
  const body = await readJson(request, schema);
  await connectDB();
  if (await Category.exists({ userId: user._id, name: body.name })) throw new HttpError(409, "You already have a category with that name");
  return success(await Category.create({ ...body, userId: user._id }), 201);
});
