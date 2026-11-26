import mongoose from "mongoose";

const TransactionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  categoryId: { type: mongoose.Schema.Types.ObjectId, ref: "Category", required: true },
  amount: { type: Number, required: true, min: 0.01 },
  type: { type: String, enum: ["income", "expense"], required: true },
  date: { type: Date, required: true, index: true },
  paymentMode: { type: String, enum: ["cash", "card", "bank", "wallet", "other"], default: "other" },
  note: { type: String, maxlength: 500, default: "" },
  recurring: { type: Boolean, default: false },
  unusual: { type: Boolean, default: false }
}, { timestamps: true });

TransactionSchema.index({ userId: 1, date: -1 });
export default mongoose.models.Transaction || mongoose.model("Transaction", TransactionSchema);
