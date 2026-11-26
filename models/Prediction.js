import mongoose from "mongoose";

const PredictionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  categoryId: { type: mongoose.Schema.Types.ObjectId, ref: "Category", required: true },
  month: { type: Number, required: true },
  year: { type: Number, required: true },
  sma: { type: Number, default: 0 },
  wma: { type: Number, default: 0 },
  regression: { type: Number, default: 0 },
  accuracy: { type: mongoose.Schema.Types.Mixed, default: {} }
}, { timestamps: true });

PredictionSchema.index({ userId: 1, categoryId: 1, month: 1, year: 1 }, { unique: true });
export default mongoose.models.Prediction || mongoose.model("Prediction", PredictionSchema);
