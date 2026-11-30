import connectDB from "@/lib/db";
import { withApi, success } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import Transaction from "@/models/Transaction";
import Category from "@/models/Category";
import Budget from "@/models/Budget";
import Alert from "@/models/Alert";

export const GET = withApi(async (request) => {
  const user = await requireUser(request);
  await connectDB();
  const now = new Date();
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const baseMatch = { userId: user._id };
  const [summaryRows, categoryRows, trendRows, budgetRows, recent, alertRows, unreadAlerts] = await Promise.all([
    Transaction.aggregate([
      { $match: { ...baseMatch, date: { $gte: monthStart, $lt: nextMonth } } },
      { $group: { _id: "$type", total: { $sum: "$amount" } } }
    ]),
    Transaction.aggregate([
      { $match: { ...baseMatch, type: "expense", date: { $gte: monthStart, $lt: nextMonth } } },
      { $group: { _id: "$categoryId", amount: { $sum: "$amount" } } },
      { $lookup: { from: "categories", localField: "_id", foreignField: "_id", as: "category" } },
      { $unwind: { path: "$category", preserveNullAndEmptyArrays: true } },
      { $project: { _id: 0, categoryId: "$_id", name: { $ifNull: ["$category.name", "Uncategorized"] }, color: { $ifNull: ["$category.color", "#6366f1"] }, amount: 1 } },
      { $sort: { amount: -1 } }
    ]),
    Transaction.aggregate([
      { $match: { ...baseMatch, date: { $gte: sixMonthsAgo, $lt: nextMonth } } },
      { $group: { _id: { month: { $dateToString: { format: "%Y-%m", date: "$date" } }, type: "$type" }, amount: { $sum: "$amount" } } },
      { $sort: { "_id.month": 1 } }
    ]),
    Budget.aggregate([
      { $match: { userId: user._id, month: now.getMonth() + 1, year: now.getFullYear() } },
      { $lookup: { from: "categories", localField: "categoryId", foreignField: "_id", as: "category" } },
      { $unwind: { path: "$category", preserveNullAndEmptyArrays: true } },
      { $lookup: { from: "transactions", let: { categoryId: "$categoryId" }, pipeline: [
        { $match: { $expr: { $and: [{ $eq: ["$categoryId", "$$categoryId"] }, { $eq: ["$userId", user._id] }, { $eq: ["$type", "expense"] }, { $gte: ["$date", monthStart] }, { $lt: ["$date", nextMonth] }] } } },
        { $group: { _id: null, spent: { $sum: "$amount" } } }
      ], as: "actual" } },
      { $project: { _id: 1, amount: 1, categoryId: 1, name: { $ifNull: ["$category.name", "Category"] }, color: { $ifNull: ["$category.color", "#6366f1"] }, spent: { $ifNull: [{ $arrayElemAt: ["$actual.spent", 0] }, 0] } } },
      { $sort: { name: 1 } }
    ]),
    Transaction.find(baseMatch).populate({ path: "categoryId", model: Category, select: "name color" }).sort({ date: -1 }).limit(6).lean(),
    Alert.find({ userId: user._id, read: false }).sort({ createdAt: -1 }).limit(5).lean(),
    Alert.countDocuments({ userId: user._id, read: false })
  ]);
  const totals = { income: 0, expense: 0 };
  summaryRows.forEach((row) => { totals[row._id] = row.total; });
  const trendMap = new Map(trendRows.map((row) => [`${row._id.month}:${row._id.type}`, row.amount]));
  const trend = [];
  for (let offset = 5; offset >= 0; offset -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    trend.push({ month: key, income: trendMap.get(`${key}:income`) || 0, expense: trendMap.get(`${key}:expense`) || 0 });
  }
  const balance = totals.income - totals.expense;
  return success({
    summary: { ...totals, balance, savingsRate: totals.income ? Math.round((balance / totals.income) * 100) : 0 },
    categories: categoryRows,
    trend,
    budgets: budgetRows,
    recent,
    alerts: alertRows,
    unreadAlerts
  });
});
