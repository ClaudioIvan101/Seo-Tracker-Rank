import mongoose from "mongoose";

const aiCitationSchema = new mongoose.Schema({
    providerResultId: { type: mongoose.Schema.Types.ObjectId, ref: "AiProviderResult", required: true, index: true },
    url: { type: String, required: true, trim: true },
    domain: { type: String, required: true, trim: true, lowercase: true },
    title: { type: String, default: "", trim: true },
    source: { type: String, default: "provider" },
}, { timestamps: true });

aiCitationSchema.index({ providerResultId: 1, url: 1 }, { unique: true });
export default mongoose.model("AiCitation", aiCitationSchema);
