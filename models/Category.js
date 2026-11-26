import mongoose from "mongoose";

const CategorySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 50 },
  type: { type: String, enum: ["income", "expense", "both"], default: "expense" },
  color: { type: String, default: "#6366f1", match: /^#[0-9a-fA-F]{6}$/ },
  icon: { type: String, default: "circle" },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
  isDefault: { type: Boolean, default: false }
}, { timestamps: true });

CategorySchema.index({ userId: 1, name: 1 }, { unique: true, partialFilterExpression: { userId: { $type: "objectId" } } });
export default mongoose.models.Category || mongoose.model("Category", CategorySchema);
