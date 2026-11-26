import connectDB from "@/lib/db";
import { withApi, success, readJson } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { HttpError } from "@/lib/errors";
import { writeAudit } from "@/lib/audit";
import Category from "@/models/Category";
import { z } from "zod";

const categorySchema = z.object({ name: z.string().trim().min(2).max(50), type: z.enum(["income", "expense", "both"]), color: z.string().regex(/^#[0-9a-fA-F]{6}$/) });

export const GET = withApi(async (request) => {
  await requireUser(request, ["admin"]);
  await connectDB();
  return success(await Category.find({ userId: null }).sort({ name: 1 }).lean());
});

export const POST = withApi(async (request) => {
  const admin = await requireUser(request, ["admin"]);
  const body = await readJson(request, categorySchema);
  await connectDB();
  if (await Category.exists({ userId: null, name: body.name })) throw new HttpError(409, "Default category already exists");
  const category = await Category.create({ ...body, userId: null, isDefault: true });
  await writeAudit(request, admin._id, "category.created", "Category", category._id, { name: category.name });
  return success(category, 201);
});
