import connectDB from "@/lib/db";
import { withApi, success, readJson } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { HttpError } from "@/lib/errors";
import { idSchema } from "@/lib/validation";
import { writeAudit } from "@/lib/audit";
import Category from "@/models/Category";
import { z } from "zod";
import Transaction from "@/models/Transaction";
import Budget from "@/models/Budget";

export const PATCH = withApi(async (request, { params }) => {
  const admin = await requireUser(request, ["admin"]);
  const { id } = await params;
  idSchema.parse(id);
  const body = await readJson(request, z.object({ name: z.string().trim().min(2).max(50).optional(), type: z.enum(["income", "expense", "both"]).optional(), color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional() }));
  await connectDB();
  const category = await Category.findOneAndUpdate({ _id: id, userId: null }, body, { new: true, runValidators: true });
  if (!category) throw new HttpError(404, "Default category not found");
  await writeAudit(request, admin._id, "category.updated", "Category", category._id);
  return success(category);
});

export const DELETE = withApi(async (request, { params }) => {
  const admin = await requireUser(request, ["admin"]);
  const { id } = await params;
  idSchema.parse(id);
  await connectDB();
  const existing = await Category.findOne({ _id: id, userId: null });
  if (!existing) throw new HttpError(404, "Default category not found");
  if (await Transaction.exists({ categoryId: id }) || await Budget.exists({ categoryId: id })) throw new HttpError(409, "This category is in use and cannot be deleted");
  const category = await Category.findOneAndDelete({ _id: id, userId: null });
  await writeAudit(request, admin._id, "category.deleted", "Category", category._id, { name: category.name });
  return success({ id });
});
