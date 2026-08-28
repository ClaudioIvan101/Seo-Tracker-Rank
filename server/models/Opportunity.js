import mongoose from "mongoose";

const evidenceSchema = new mongoose.Schema(
    {
        sourceType: {
            type: String,
            enum: ["page_audit", "ranking", "search_console", "ai_visibility", "citation"],
            required: true,
        },
        sourceId: {
            type: mongoose.Schema.Types.ObjectId,
            default: null,
        },
        metric: {
            type: String,
            required: true,
        },
        details: {
            type: mongoose.Schema.Types.Mixed,
            default: {},
        },
        capturedAt: {
            type: Date,
            default: Date.now,
        },
    },
    { _id: false },
);

const aiSolutionSchema = new mongoose.Schema(
    {
        suggestedTitle: { type: String, default: "" },
        suggestedMetaDescription: { type: String, default: "" },
        suggestedH1: { type: String, default: "" },
        suggestedHeadings: { type: [String], default: [] },
        suggestedFaq: {
            type: [
                {
                    question: { type: String, default: "" },
                    answer: { type: String, default: "" },
                },
            ],
            default: [],
        },
        contentBrief: { type: String, default: "" },
        actionPlan: { type: [String], default: [] },
        generatedAt: { type: Date, default: null },
    },
    { _id: false },
);

const opportunitySchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },
        projectId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Project",
            required: true,
            index: true,
        },
        type: {
            type: String,
            enum: [
                "technical_issue",
                "gsc_high_impressions_low_ctr",
                "keyword_competitor_gap",
                "ai_prompt_competitor_gap",
                "source_citation_gap",
            ],
            required: true,
        },
        category: {
            type: String,
            enum: ["technical", "seo", "ai_search", "competitors"],
            required: true,
            index: true,
        },
        title: {
            type: String,
            required: true,
            trim: true,
        },
        description: {
            type: String,
            required: true,
            trim: true,
        },
        status: {
            type: String,
            enum: ["open", "in_progress", "completed", "dismissed"],
            default: "open",
            index: true,
        },
        priority: {
            type: String,
            enum: ["critical", "high", "medium", "low"],
            default: "medium",
        },
        impact: {
            type: String,
            enum: ["high", "medium", "low"],
            default: "medium",
        },
        confidence: {
            type: Number,
            min: 0,
            max: 100,
            default: 80,
        },
        effort: {
            type: String,
            enum: ["low", "medium", "high"],
            default: "medium",
        },
        score: {
            type: Number,
            min: 0,
            max: 100,
            default: 50,
            index: true,
        },
        targetUrl: {
            type: String,
            default: "",
        },
        targetQuery: {
            type: String,
            default: "",
        },
        competitorName: {
            type: String,
            default: "",
        },
        evidence: {
            type: [evidenceSchema],
            default: [],
        },
        recommendedActions: {
            type: [String],
            default: [],
        },
        aiSolution: {
            type: aiSolutionSchema,
            default: () => ({}),
        },
        idempotencyKey: {
            type: String,
            required: true,
        },
    },
    { timestamps: true },
);

opportunitySchema.index({ projectId: 1, idempotencyKey: 1 }, { unique: true });
opportunitySchema.index({ projectId: 1, status: 1, score: -1 });

export default mongoose.models.Opportunity || mongoose.model("Opportunity", opportunitySchema);
