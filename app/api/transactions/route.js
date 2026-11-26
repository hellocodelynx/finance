import connectDB from "@/lib/db";
import { withApi, success, readJson } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { HttpError } from "@/lib/errors";
import { transactionSchema } from "@/lib/validation";
import { detectAnomaly } from "@/lib/prediction";
import Transaction from "@/models/Transaction";
import Category from "@/models/Category";
import Alert from "@/models/Alert";
import { refreshBudgetAlerts } from "@/lib/budgetAlerts";
import { z } from "zod";

const querySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  type: z.enum(["income", "expense"]).optional(),
  categoryId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  search: z.string().max(100).optional()
});

export const GET = withApi(async (request) => {
  const user = await requireUser(request);
  const query = querySchema.parse(Object.fromEntries(new URL(request.url).searchParams));
  const filter = { userId: user._id };
  if (query.type) filter.type = query.type;
  if (query.categoryId) filter.categoryId = query.categoryId;
  if (query.from || query.to) filter.date = { ...(query.from ? { $gte: query.from } : {}), ...(query.to ? { $lte: query.to } : {}) };
  if (query.search) filter.note = { $regex: query.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
  await connectDB();
  const [items, total] = await Promise.all([
    Transaction.find(filter).populate("categoryId", "name color").sort({ date: -1, _id: -1 }).skip((query.page - 1) * query.limit).limit(query.limit).lean(),
    Transaction.countDocuments(filter)
  ]);
  return success({ items, page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) });
});

export const POST = withApi(async (request) => {
  const user = await requireUser(request);
  const body = await readJson(request, transactionSchema);
  await connectDB();
  const category = await Category.findOne({ _id: body.categoryId, $or: [{ userId: user._id }, { userId: null }] });
  if (!category || (category.type !== "both" && category.type !== body.type)) throw new HttpError(400, "Choose a category valid for this transaction type");
  const start = new Date(body.date); start.setMonth(start.getMonth() - 6);
  const history = await Transaction.find({ userId: user._id, categoryId: category._id, type: body.type, date: { $gte: start, $lt: body.date } }).select("amount").lean();
  const unusual = body.type === "expense" && detectAnomaly(body.amount, history.map((entry) => entry.amount));
  const transaction = await Transaction.create({ ...body, userId: user._id, unusual });
  if (unusual) await Alert.create({ userId: user._id, type: "anomaly", referenceId: transaction._id, message: `Unusual ${category.name.toLowerCase()} transaction: ${body.amount.toFixed(2)}` });
  if (body.type === "expense") await refreshBudgetAlerts(user._id, category._id, body.date);
  return success(await transaction.populate("categoryId", "name color"), 201);
});
