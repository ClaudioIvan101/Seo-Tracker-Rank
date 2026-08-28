import mongoose from "mongoose";

const gscSyncRunSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true, index: true },
    propertyId: { type: mongoose.Schema.Types.ObjectId, ref: "SearchConsoleProperty", required: true },
    jobId: { type: mongoose.Schema.Types.ObjectId, ref: "Job", default: null },
    status: { type: String, enum: ["queued", "running", "completed", "failed"], default: "queued", index: true },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    capturedAt: { type: Date, default: null },
    safeError: { type: String, default: "" },
}, { timestamps: true });

gscSyncRunSchema.index({ projectId: 1, createdAt: -1 });

export default mongoose.model("GscSyncRun", gscSyncRunSchema);
