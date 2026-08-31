import mongoose from "mongoose";

const jobSchema = new mongoose.Schema({
    type: { type: String, enum: ["page_audit", "site_discovery", "rank_check", "gsc_sync", "ai_visibility_run", "ai_provider_query"], required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true, index: true },
    siteAuditRunId: { type: mongoose.Schema.Types.ObjectId, ref: "SiteAuditRun", default: null, index: true },
    payload: {
        url: { type: String, default: "", trim: true },
        keywordId: { type: mongoose.Schema.Types.ObjectId, ref: "Keyword", default: null },
        gscSyncRunId: { type: mongoose.Schema.Types.ObjectId, ref: "GscSyncRun", default: null },
        aiVisibilityRunId: { type: mongoose.Schema.Types.ObjectId, ref: "AiVisibilityRun", default: null },
        aiProviderResultId: { type: mongoose.Schema.Types.ObjectId, ref: "AiProviderResult", default: null },
    },
    idempotencyKey: { type: String, required: true },
    status: { type: String, enum: ["queued", "running", "completed", "failed", "cancelled"], default: "queued", index: true },
    stage: { type: String, default: "queued" },
    progress: {
        current: { type: Number, min: 0, default: 0 },
        total: { type: Number, min: 0, default: 1 },
        message: { type: String, default: "En cola" },
    },
    attempts: { type: Number, min: 0, default: 0 },
    maxAttempts: { type: Number, min: 1, default: 3 },
    nextRunAt: { type: Date, default: Date.now, index: true },
    lockedAt: { type: Date, default: null },
    leaseExpiresAt: { type: Date, default: null, index: true },
    startedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    safeError: { type: String, default: "" },
    technicalError: { type: String, default: "", select: false },
    // A partial unique index below uses this marker to enforce one active job
    // per project without blocking completed history.
    activeProjectSlot: { type: String, default: "active" },
}, { timestamps: true });

jobSchema.index({ projectId: 1, type: 1, idempotencyKey: 1 }, { unique: true });
jobSchema.index(
    { projectId: 1, activeProjectSlot: 1 },
    { unique: true, partialFilterExpression: { activeProjectSlot: "active" } },
);
jobSchema.index({ userId: 1, projectId: 1, createdAt: -1 });

export default mongoose.model("Job", jobSchema);
