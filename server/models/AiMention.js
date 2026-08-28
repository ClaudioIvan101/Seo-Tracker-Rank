import mongoose from "mongoose";

const aiMentionSchema = new mongoose.Schema({
    providerResultId: { type: mongoose.Schema.Types.ObjectId, ref: "AiProviderResult", required: true, index: true },
    entityType: { type: String, enum: ["brand", "competitor"], required: true },
    entityName: { type: String, required: true, trim: true },
    count: { type: Number, required: true, min: 1 },
    excerpt: { type: String, required: true, maxlength: 800 },
    explicitListPosition: { type: Number, default: null, min: 1 },
}, { timestamps: true });

aiMentionSchema.index({ providerResultId: 1, entityType: 1, entityName: 1 }, { unique: true });
export default mongoose.model("AiMention", aiMentionSchema);
