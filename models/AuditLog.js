import mongoose from "mongoose";

const AuditLogSchema = new mongoose.Schema({
  actorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  action: { type: String, required: true, maxlength: 100 },
  targetType: { type: String, required: true, maxlength: 50 },
  targetId: { type: mongoose.Schema.Types.ObjectId, default: null },
  details: { type: mongoose.Schema.Types.Mixed, default: {} },
  ip: { type: String, default: "" }
}, { timestamps: true });

AuditLogSchema.index({ createdAt: -1 });
export default mongoose.models.AuditLog || mongoose.model("AuditLog", AuditLogSchema);
