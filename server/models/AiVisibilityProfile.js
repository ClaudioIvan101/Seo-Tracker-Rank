import mongoose from "mongoose";

const competitorSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true, maxlength: 120 },
    aliases: { type: [String], default: [] },
}, { _id: false });

const aiVisibilityProfileSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true, unique: true, index: true },
    brandName: { type: String, required: true, trim: true, maxlength: 120 },
    brandAliases: { type: [String], default: [] },
    category: { type: String, default: "", trim: true, maxlength: 160 },
    country: { type: String, required: true, uppercase: true, maxlength: 2 },
    language: { type: String, required: true, lowercase: true, maxlength: 10 },
    competitors: { type: [competitorSchema], default: [] },
}, { timestamps: true });

export default mongoose.model("AiVisibilityProfile", aiVisibilityProfileSchema);
