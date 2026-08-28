import mongoose from "mongoose";

const rankingSnapshotSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true, index: true },
    keywordId: { type: mongoose.Schema.Types.ObjectId, ref: "Keyword", required: true, index: true },
    jobId: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true, unique: true },
    position: { type: Number, min: 1, default: null },
    resultUrl: { type: String, default: "" },
    resultTitle: { type: String, default: "" },
    resultDomain: { type: String, default: "" },
    resultType: { type: String, default: "organic" },
    topLeaders: {
        type: [
            {
                position: { type: Number, required: true },
                title: { type: String, default: "" },
                url: { type: String, default: "" },
                domain: { type: String, default: "" },
                description: { type: String, default: "" },
            },
        ],
        default: [],
    },
    searchSettings: {
        locationName: { type: String, required: true },
        languageCode: { type: String, required: true },
        device: { type: String, required: true },
        depth: { type: Number, required: true },
    },
    source: { type: String, enum: ["dataforseo", "google_direct"], required: true },
    providerCost: { type: Number, default: null },
    capturedAt: { type: Date, required: true, index: true },
}, { timestamps: true });


rankingSnapshotSchema.index({ keywordId: 1, capturedAt: -1 });

export default mongoose.model("RankingSnapshot", rankingSnapshotSchema);
