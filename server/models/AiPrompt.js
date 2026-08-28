import mongoose from "mongoose";

const aiPromptSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true, index: true },
    text: { type: String, required: true, trim: true, maxlength: 1200 },
    country: { type: String, required: true, uppercase: true, maxlength: 2 },
    language: { type: String, required: true, lowercase: true, maxlength: 10 },
    active: { type: Boolean, default: true, index: true },
    source: { type: String, enum: ["template", "manual"], default: "manual" },
}, { timestamps: true });

aiPromptSchema.index({ userId: 1, projectId: 1, active: 1 });
aiPromptSchema.index({ projectId: 1, text: 1 }, { unique: true });

export default mongoose.model("AiPrompt", aiPromptSchema);
