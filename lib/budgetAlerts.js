import Alert from "@/models/Alert";
import Budget from "@/models/Budget";
import Transaction from "@/models/Transaction";

export async function refreshBudgetAlerts(userId, categoryId, date) {
  const month = date.getMonth() + 1;
  const year = date.getFullYear();
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 1);
  const [budget, total] = await Promise.all([
    Budget.findOne({ userId, categoryId, month, year }),
    Transaction.aggregate([
      { $match: { userId, categoryId, type: "expense", date: { $gte: start, $lt: end } } },
      { $group: { _id: null, amount: { $sum: "$amount" } } }
    ])
  ]);
  if (!budget) return;
  const spent = total[0]?.amount || 0;
  // Create each threshold alert once per budget, even when later expenses are added.
  for (const threshold of [80, 100]) {
    if (spent < budget.amount * threshold / 100) continue;
    const alreadyExists = await Alert.exists({ userId, type: "budget", referenceId: budget._id, threshold });
    if (!alreadyExists) {
      await Alert.create({ userId, type: "budget", referenceId: budget._id, threshold, message: `${threshold}% of your monthly category budget has been used` });
    }
  }
}
