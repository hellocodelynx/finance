import connectDB from "@/lib/db";
import { withApi, success, readJson } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { HttpError } from "@/lib/errors";
import { budgetSchema } from "@/lib/validation";
import Budget from "@/models/Budget";
import Category from "@/models/Category";
import Transaction from "@/models/Transaction";
import Alert from "@/models/Alert";
import { z } from "zod";
import { refreshBudgetAlerts } from "@/lib/budgetAlerts";

async function budgetItems(userId, month, year) {
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 1);
  const budgets = await Budget.find({ userId, month, year }).populate("categoryId", "name color").sort({ createdAt: 1 }).lean();
  const totals = await Transaction.aggregate([
    { $match: { userId, type: "expense", date: { $gte: start, $lt: end } } },
    { $group: { _id: "$categoryId", spent: { $sum: "$amount" } } }
  ]);
  const spentByCategory = new Map(totals.map((entry) => [entry._id.toString(), entry.spent]));
  return budgets.map((budget) => ({ ...budget, spent: spentByCategory.get(budget.categoryId._id.toString()) || 0 }));
}

export const GET = withApi(async (request) => {
  const user = await requireUser(request);
  const now = new Date();
  const query = z.object({ month: z.coerce.number().int().min(1).max(12).default(now.getMonth() + 1), year: z.coerce.number().int().min(2000).max(2200).default(now.getFullYear()) }).parse(Object.fromEntries(new URL(request.url).searchParams));
  await connectDB();
  return success(await budgetItems(user._id, query.month, query.year));
});

export const POST = withApi(async (request) => {
  const user = await requireUser(request);
  const body = await readJson(request, budgetSchema);
  await connectDB();
  const category = await Category.findOne({ _id: body.categoryId, $or: [{ userId: user._id }, { userId: null }] });
  if (!category || category.type === "income") throw new HttpError(400, "Choose an expense category");
  if (await Budget.exists({ userId: user._id, categoryId: body.categoryId, month: body.month, year: body.year })) throw new HttpError(409, "A budget already exists for this category and month");
  const budget = await Budget.create({ ...body, userId: user._id });
  const items = await budgetItems(user._id, body.month, body.year);
  const created = items.find((item) => item._id.toString() === budget._id.toString());
  await refreshBudgetAlerts(user._id, category._id, new Date(body.year, body.month - 1, 1));
  return success(created, 201);
});
