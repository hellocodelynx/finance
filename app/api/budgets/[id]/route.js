import connectDB from "@/lib/db";
import { withApi, success, readJson } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { HttpError } from "@/lib/errors";
import { idSchema } from "@/lib/validation";
import Budget from "@/models/Budget";
import { z } from "zod";

export const PATCH = withApi(async (request, { params }) => {
  const user = await requireUser(request);
  const { id } = await params;
  idSchema.parse(id);
  const body = await readJson(request, z.object({ amount: z.coerce.number().positive().max(100000000) }));
  await connectDB();
  const budget = await Budget.findOneAndUpdate({ _id: id, userId: user._id }, body, { new: true, runValidators: true }).populate("categoryId", "name color");
  if (!budget) throw new HttpError(404, "Budget not found");
  return success(budget);
});

export const DELETE = withApi(async (request, { params }) => {
  const user = await requireUser(request);
  const { id } = await params;
  idSchema.parse(id);
  await connectDB();
  const budget = await Budget.findOneAndDelete({ _id: id, userId: user._id });
  if (!budget) throw new HttpError(404, "Budget not found");
  return success({ id });
});
