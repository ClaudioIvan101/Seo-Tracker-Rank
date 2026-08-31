import mongoose from "mongoose";

const encryptedResultSchema = new mongoose.Schema({
    ciphertext: { type: String, required: true },
    iv: { type: String, required: true },
    authTag: { type: String, required: true },
}, { _id: false });

const aiProviderResultSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true, index: true },
    runId: { type: mongoose.Schema.Types.ObjectId, ref: "AiVisibilityRun", required: true, index: true },
    promptId: { type: mongoose.Schema.Types.ObjectId, ref: "AiPrompt", required: true, index: true },
    jobId: { type: mongoose.Schema.Types.ObjectId, ref: "Job", default: undefined, unique: true, sparse: true },
    provider: { type: String, enum: ["dataforseo_ai_overview", "google_ai_overview", "openai", "gemini", "perplexity"], required: true },
    status: { type: String, enum: ["queued", "running", "completed", "failed", "cancelled", "not_configured"], default: "queued", index: true },
    model: { type: String, default: "" },
    providerRequestId: { type: String, default: "" },
    responsePreview: { type: String, default: "", maxlength: 1200 },
    encryptedResponse: { type: encryptedResultSchema, default: null, select: false },
    usage: { inputTokens: { type: Number, default: null }, outputTokens: { type: Number, default: null }, totalTokens: { type: Number, default: null }, cost: { type: Number, default: null } },
    safeError: { type: String, default: "" },
    capturedAt: { type: Date, default: null },
}, { timestamps: true });

aiProviderResultSchema.index({ runId: 1, promptId: 1, provider: 1 }, { unique: true });

export default mongoose.model("AiProviderResult", aiProviderResultSchema);
