import mongoose from "mongoose";

const issueSchema = new mongoose.Schema({
    code: { type: String },
    severity: { type: String, enum: ["critical", "warning", "info"], required: true },
    message: { type: String, required: true },
    evidence: { type: String },
    selector: { type: String },
    category: { type: String, required: true },
    recommendation: { type: String, required: true },
}, { _id: false });

const pageAuditSchema = new mongoose.Schema({
    jobId: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true, unique: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true, index: true },
    siteAuditRunId: { type: mongoose.Schema.Types.ObjectId, ref: "SiteAuditRun", default: null, index: true },
    crawlPageId: { type: mongoose.Schema.Types.ObjectId, ref: "CrawlPage", default: null, index: true },
    url: { type: String, required: true },
    finalUrl: { type: String, default: "" },
    httpStatus: { type: Number, min: 0, default: 0 },
    contentType: { type: String, default: "" },
    source: { type: String, default: "browserbase" },
    capturedAt: { type: Date, default: Date.now },
    overallScore: { type: Number, min: 0, max: 100, default: 0 },
    categories: {
        seo: { type: Number, default: 0 },
        performance: { type: Number, default: 0 },
        accessibility: { type: Number, default: 0 },
        bestPractices: { type: Number, default: 0 },
    },
    issueSummary: {
        critical: { type: Number, min: 0, default: 0 },
        warning: { type: Number, min: 0, default: 0 },
        info: { type: Number, min: 0, default: 0 },
    },
    metaData: { type: mongoose.Schema.Types.Mixed, default: {} },
    headings: { type: mongoose.Schema.Types.Mixed, default: {} },
    links: { type: mongoose.Schema.Types.Mixed, default: {} },
    images: { type: mongoose.Schema.Types.Mixed, default: {} },
    loadTime: { type: Number, default: 0 },
    pageSize: { type: Number, default: 0 },
    wordCount: { type: Number, default: 0 },
    performanceData: {
        status: { type: String, enum: ["available", "unavailable", "failed"], default: "unavailable" },
        source: { type: String, default: "" },
        strategy: { type: String, default: "mobile" },
        lighthouse: { type: mongoose.Schema.Types.Mixed, default: null },
        fieldData: { type: mongoose.Schema.Types.Mixed, default: null },
        capturedAt: { type: Date, default: null },
    },
    issues: { type: [issueSchema], default: [] },
}, { timestamps: true });

pageAuditSchema.index({ userId: 1, projectId: 1, capturedAt: -1 });

export default mongoose.model("PageAudit", pageAuditSchema);
