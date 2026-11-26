import connectDB from "@/lib/db";
import { withApi, success } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import User from "@/models/User";
import Transaction from "@/models/Transaction";
import Budget from "@/models/Budget";

export const GET = withApi(async (request) => {
  await requireUser(request, ["admin"]);
  await connectDB();
  const regularUsers = await User.find({ role: "user" }).select("_id name email").lean();
  const regularUserIds = regularUsers.map((user) => user._id);
  const [users, activeUsers, transactions, budgets, volume, userVolumeRows] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ active: true }),
    Transaction.countDocuments({ userId: { $in: regularUserIds } }),
    Budget.countDocuments({ userId: { $in: regularUserIds } }),
    Transaction.aggregate([
      { $match: { userId: { $in: regularUserIds } } },
      { $group: { _id: "$type", total: { $sum: "$amount" } } },
      { $sort: { _id: 1 } }
    ]),
    Transaction.aggregate([
      { $match: { userId: { $in: regularUserIds } } },
      { $group: { _id: { userId: "$userId", type: "$type" }, total: { $sum: "$amount" } } }
    ])
  ]);
  const volumeByUser = new Map(regularUsers.map((user) => [
    user._id.toString(),
    { userId: user._id, name: user.name, email: user.email, expense: 0, income: 0 }
  ]));
  for (const row of userVolumeRows) {
    const userVolume = volumeByUser.get(row._id.userId.toString());
    if (userVolume) userVolume[row._id.type] = row.total;
  }
  return success({ users, activeUsers, transactions, budgets, volume, volumeByUser: [...volumeByUser.values()] });
});
