import mongoose from "mongoose";

const aiVisibilityRunSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true, index: true },
    promptIds: { type: [mongoose.Schema.Types.ObjectId], default: [] },
    providers: { type: [String], default: [] },
    plannedExecutions: { type: Number, required: true, min: 1 },
    completedExecutions: { type: Number, default: 0 },
    failedExecutions: { type: Number, default: 0 },
    status: { type: String, enum: ["queued", "running", "completed", "partial", "failed", "cancelled"], default: "queued", index: true },
    idempotencyKey: { type: String, required: true },
    safeError: { type: String, default: "" },
    startedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    activeProjectSlot: { type: String, default: "active" },
}, { timestamps: true });

aiVisibilityRunSchema.index({ projectId: 1, idempotencyKey: 1 }, { unique: true });
aiVisibilityRunSchema.index({ projectId: 1, activeProjectSlot: 1 }, { unique: true, partialFilterExpression: { activeProjectSlot: "active" } });
aiVisibilityRunSchema.index({ userId: 1, projectId: 1, createdAt: -1 });

export default mongoose.model("AiVisibilityRun", aiVisibilityRunSchema);
