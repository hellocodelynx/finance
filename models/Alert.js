import mongoose from "mongoose";

const AlertSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  type: { type: String, enum: ["budget", "anomaly", "system"], required: true },
  message: { type: String, required: true, maxlength: 300 },
  threshold: { type: Number, default: null },
  read: { type: Boolean, default: false },
  referenceId: { type: mongoose.Schema.Types.ObjectId, default: null }
}, { timestamps: true });

AlertSchema.index({ userId: 1, read: 1, createdAt: -1 });
AlertSchema.index({ userId: 1, referenceId: 1, threshold: 1 }, { unique: true, partialFilterExpression: { type: "budget", threshold: { $type: "number" } } });
export default mongoose.models.Alert || mongoose.model("Alert", AlertSchema);
