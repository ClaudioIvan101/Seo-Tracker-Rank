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

const analysisSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", default: null, index: true },
    url: { type: String, required: true },
    finalUrl: { type: String, default: "" },
    httpStatus: { type: Number, min: 0, default: 0 },
    contentType: { type: String, default: "" },
    scope: { type: String, enum: ["page", "site"], default: "page", required: true },
    pagesDiscovered: { type: Number, min: 0, default: 0 },
    pagesAudited: { type: Number, min: 0, default: 0 },
    issueSummary: {
        critical: { type: Number, min: 0, default: 0 },
        warning: { type: Number, min: 0, default: 0 },
        info: { type: Number, min: 0, default: 0 },
    },
    overallScore: { type: Number, min: 0, max: 100, default: 0 },
    scoringStatus: { type: String, enum: ["pending", "completed"], default: null },
    categories: {
        seo: { type: Number, default: 0 },
        performance: { type: Number, default: 0 },
        accessibility: { type: Number, default: 0 },
        bestPractices: { type: Number, default: 0 },
    },
    metaData: {
        title: { type: String, default: "" },
        description: { type: String, default: "" },
        canonicalUrl: { type: String, default: "" },
        robots: { type: String, default: "" },
        ogTitle: { type: String, default: "" },
        ogDescription: { type: String, default: "" },
        ogType: { type: String, default: "" },
        ogImage: { type: String, default: "" },
        twitterCard: { type: String, default: "" },
        charset: { type: String, default: "" },
        viewport: { type: String, default: "" },
        links: { type: Number, default: 0 },
        images: { type: Number, default: 0 },
        forms: { type: Number, default: 0 },
        audios: { type: Number, default: 0 },
        videos: { type: Number, default: 0 },
    },
    headings: {
        h1: { type: Number, default: 0 },
        h2: { type: Number, default: 0 },
        h3: { type: Number, default: 0 },
        h4: { type: Number, default: 0 },
        h5: { type: Number, default: 0 },
        h6: { type: Number, default: 0 },
        h1Texts: [String],
    },
    links: {
        internal: { type: Number, default: 0 },
        external: { type: Number, default: 0 },
        total: { type: Number, default: 0 },
    },
    images: {
        missingAlt: { type: Number, default: 0 },
        total: { type: Number, default: 0 },
        withAlt: { type: Number, default: 0 },
    },
    keywords: [
        {
            word: String,
            count: Number,
            density: Number
        }
    ],
    issues: [issueSchema],
    loadTime: { type: Number, default: 0 },
    pageSize: { type: Number, default: 0 },
    wordCount: { type: Number, default: 0 },
    status: { type: String, enum: ["queued", "running", "completed", "failed"], default: "queued" },
    startedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    error: { type: String, default: "" }
}, { timestamps: true });

analysisSchema.index({ userId: 1, projectId: 1, createdAt: -1 });

const Analysis = mongoose.model("Analysis", analysisSchema);
export { Analysis };
export default Analysis;
