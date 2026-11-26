import connectDB from "@/lib/db";
import { withApi, success } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { forecastSeries, forecastAccuracy } from "@/lib/prediction";
import Transaction from "@/models/Transaction";
import Prediction from "@/models/Prediction";

export const GET = withApi(async (request) => {
  const user = await requireUser(request);
  await connectDB();
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - 12, 1);
  const groups = await Transaction.aggregate([
    { $match: { userId: user._id, type: "expense", date: { $gte: start } } },
    { $group: { _id: { categoryId: "$categoryId", month: { $dateToString: { format: "%Y-%m", date: "$date" } } }, amount: { $sum: "$amount" } } },
    { $lookup: { from: "categories", localField: "_id.categoryId", foreignField: "_id", as: "category" } },
    { $unwind: { path: "$category", preserveNullAndEmptyArrays: true } },
    { $sort: { "_id.month": 1 } }
  ]);
  const categories = new Map();
  groups.forEach((entry) => {
    const id = entry._id.categoryId.toString();
    if (!categories.has(id)) categories.set(id, { categoryId: entry._id.categoryId, name: entry.category?.name || "Category", color: entry.category?.color || "#6366f1", history: new Map() });
    categories.get(id).history.set(entry._id.month, entry.amount);
  });
  const result = Array.from(categories.values()).map((category) => {
    const values = [];
    for (let offset = 12; offset >= 1; offset -= 1) {
      const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      values.push(category.history.get(key) || 0);
    }
    const forecasts = forecastSeries(values);
    return {
      categoryId: category.categoryId,
      name: category.name,
      color: category.color,
      history: values,
      ...forecasts,
      accuracy: Object.fromEntries(["sma", "wma", "regression"].map((method) => [method, forecastAccuracy(values, method)]))
    };
  });
  const next = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  if (result.length) {
    await Prediction.bulkWrite(result.map((entry) => ({
      updateOne: {
        filter: { userId: user._id, categoryId: entry.categoryId, month: next.getMonth() + 1, year: next.getFullYear() },
        update: { $set: { sma: entry.sma, wma: entry.wma, regression: entry.regression, accuracy: entry.accuracy } },
        upsert: true
      }
    })));
  }
  return success({ month: next.getMonth() + 1, year: next.getFullYear(), categories: result });
});
