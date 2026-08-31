import mongoose from "mongoose";

const crawlPageSchema = new mongoose.Schema({
    siteAuditRunId: { type: mongoose.Schema.Types.ObjectId, ref: "SiteAuditRun", required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true, index: true },
    url: { type: String, required: true },
    source: { type: String, enum: ["homepage", "robots", "sitemap", "internal_link"], required: true },
    status: { type: String, enum: ["queued", "auditing", "completed", "failed", "excluded", "cancelled"], default: "queued" },
    exclusionReason: { type: String, default: "" },
    canonicalUrl: { type: String, default: "" },
    httpStatus: { type: Number, default: 0 },
    indexable: { type: Boolean, default: null },
    pageAuditJobId: { type: mongoose.Schema.Types.ObjectId, ref: "Job", default: null },
    pageAuditId: { type: mongoose.Schema.Types.ObjectId, ref: "PageAudit", default: null },
    capturedAt: { type: Date, default: null },
}, { timestamps: true });

crawlPageSchema.index({ siteAuditRunId: 1, url: 1 }, { unique: true });
crawlPageSchema.index({ userId: 1, siteAuditRunId: 1, createdAt: 1 });

export default mongoose.model("CrawlPage", crawlPageSchema);
