import mongoose from "mongoose";

const gscMetricSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true, index: true },
    syncRunId: { type: mongoose.Schema.Types.ObjectId, ref: "GscSyncRun", required: true, index: true },
    kind: { type: String, enum: ["daily", "query", "page", "query_page", "query_context"], required: true, index: true },
    date: { type: String, default: "" },
    query: { type: String, default: "" },
    page: { type: String, default: "" },
    country: { type: String, default: "" },
    device: { type: String, default: "" },
    clicks: { type: Number, default: 0 },
    impressions: { type: Number, default: 0 },
    ctr: { type: Number, default: 0 },
    position: { type: Number, default: 0 },
}, { timestamps: true });

gscMetricSchema.index({ syncRunId: 1, kind: 1 });
gscMetricSchema.index({ projectId: 1, kind: 1, createdAt: -1 });

export default mongoose.model("GscMetric", gscMetricSchema);
