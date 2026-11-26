import mongoose from "mongoose";

const BudgetSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  categoryId: { type: mongoose.Schema.Types.ObjectId, ref: "Category", required: true },
  amount: { type: Number, required: true, min: 0.01 },
  month: { type: Number, required: true, min: 1, max: 12 },
  year: { type: Number, required: true }
}, { timestamps: true });

BudgetSchema.index({ userId: 1, categoryId: 1, month: 1, year: 1 }, { unique: true });
export default mongoose.models.Budget || mongoose.model("Budget", BudgetSchema);
