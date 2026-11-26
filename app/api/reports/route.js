import connectDB from "@/lib/db";
import { withApi, success } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { z } from "zod";
import Transaction from "@/models/Transaction";

export const GET = withApi(async (request) => {
  const user = await requireUser(request);
  const now = new Date();
  const query = z.object({
    period: z.enum(["month", "year"]).default("month"),
    month: z.coerce.number().int().min(1).max(12).default(now.getMonth() + 1),
    year: z.coerce.number().int().min(2000).max(2200).default(now.getFullYear())
  }).parse(Object.fromEntries(new URL(request.url).searchParams));
  await connectDB();
  const start = query.period === "year" ? new Date(query.year, 0, 1) : new Date(query.year, query.month - 1, 1);
  const end = query.period === "year" ? new Date(query.year + 1, 0, 1) : new Date(query.year, query.month, 1);
  const [totals, categories, series, transactions] = await Promise.all([
    Transaction.aggregate([
      { $match: { userId: user._id, date: { $gte: start, $lt: end } } },
      { $group: { _id: "$type", total: { $sum: "$amount" }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]),
    Transaction.aggregate([
      { $match: { userId: user._id, type: "expense", date: { $gte: start, $lt: end } } },
      { $group: { _id: "$categoryId", total: { $sum: "$amount" } } },
      { $lookup: { from: "categories", localField: "_id", foreignField: "_id", as: "category" } },
      { $unwind: { path: "$category", preserveNullAndEmptyArrays: true } },
      { $project: { name: { $ifNull: ["$category.name", "Uncategorized"] }, color: { $ifNull: ["$category.color", "#6366f1"] }, total: 1 } },
      { $sort: { total: -1 } }
    ]),
    Transaction.aggregate([
      { $match: { userId: user._id, date: { $gte: start, $lt: end } } },
      { $group: { _id: { period: { $dateToString: { format: query.period === "year" ? "%Y-%m" : "%Y-%m-%d", date: "$date" } }, type: "$type" }, total: { $sum: "$amount" } } },
      { $sort: { "_id.period": 1 } }
    ]),
    Transaction.find({ userId: user._id, date: { $gte: start, $lt: end } }).populate("categoryId", "name").sort({ date: -1 }).limit(5000).lean()
  ]);
  return success({ period: query.period, month: query.month, year: query.year, totals, categories, series, transactions });
});
