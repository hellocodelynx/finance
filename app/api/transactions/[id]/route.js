import connectDB from "@/lib/db";
import { withApi, success, readJson } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { HttpError } from "@/lib/errors";
import { transactionSchema, idSchema } from "@/lib/validation";
import Transaction from "@/models/Transaction";
import Category from "@/models/Category";
import Alert from "@/models/Alert";

export const PATCH = withApi(async (request, { params }) => {
  const user = await requireUser(request);
  const { id } = await params;
  idSchema.parse(id);
  const body = await readJson(request, transactionSchema);
  await connectDB();
  const category = await Category.findOne({ _id: body.categoryId, $or: [{ userId: user._id }, { userId: null }] });
  if (!category || (category.type !== "both" && category.type !== body.type)) throw new HttpError(400, "Choose a category valid for this transaction type");
  const transaction = await Transaction.findOneAndUpdate({ _id: id, userId: user._id }, body, { new: true, runValidators: true }).populate("categoryId", "name color");
  if (!transaction) throw new HttpError(404, "Transaction not found");
  await Alert.deleteMany({ userId: user._id, referenceId: transaction._id, type: "anomaly" });
  return success(transaction);
});

export const DELETE = withApi(async (request, { params }) => {
  const user = await requireUser(request);
  const { id } = await params;
  idSchema.parse(id);
  await connectDB();
  const transaction = await Transaction.findOneAndDelete({ _id: id, userId: user._id });
  if (!transaction) throw new HttpError(404, "Transaction not found");
  await Alert.deleteMany({ userId: user._id, referenceId: transaction._id });
  return success({ id });
});
