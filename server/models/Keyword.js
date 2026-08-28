import mongoose from "mongoose";

const keywordSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true, index: true },
    phrase: { type: String, required: true, trim: true, lowercase: true, maxlength: 180 },
    active: { type: Boolean, default: true, index: true },
    lastCheckedAt: { type: Date, default: null },
}, { timestamps: true });

keywordSchema.index({ projectId: 1, phrase: 1 }, { unique: true });
keywordSchema.index({ userId: 1, projectId: 1, active: 1 });

export default mongoose.model("Keyword", keywordSchema);
