import mongoose from "mongoose";

const siteAuditRunSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true, index: true },
    rootUrl: { type: String, required: true },
    idempotencyKey: { type: String, required: true },
    // Holds the per-project crawl lock for the lifetime of the run. Child page
    // jobs do not own this lock, so completing discovery cannot allow a second
    // crawl to start while the first one is still auditing pages.
    activeProjectSlot: { type: String, default: "active" },
    status: { type: String, enum: ["queued", "discovering", "running", "completed", "failed", "cancelled"], default: "queued", index: true },
    source: { type: String, default: "site_crawl" },
    capturedAt: { type: Date, default: null },
    pagesDiscovered: { type: Number, min: 0, default: 0 },
    pagesSelected: { type: Number, min: 0, default: 0 },
    pagesAudited: { type: Number, min: 0, default: 0 },
    pagesFailed: { type: Number, min: 0, default: 0 },
    pagesExcluded: { type: Number, min: 0, default: 0 },
    safeError: { type: String, default: "" },
    startedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
}, { timestamps: true });

siteAuditRunSchema.index({ projectId: 1, idempotencyKey: 1 }, { unique: true });
siteAuditRunSchema.index(
    { projectId: 1, activeProjectSlot: 1 },
    { unique: true, partialFilterExpression: { activeProjectSlot: "active" } },
);
siteAuditRunSchema.index({ userId: 1, projectId: 1, createdAt: -1 });

export default mongoose.model("SiteAuditRun", siteAuditRunSchema);
