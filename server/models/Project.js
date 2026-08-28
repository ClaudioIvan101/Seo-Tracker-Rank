import mongoose from "mongoose";

const competitorSchema = new mongoose.Schema({
    domain: { type: String, required: true, trim: true, lowercase: true },
}, { _id: false });

const projectSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    url: { type: String, required: true, trim: true },
    domain: { type: String, required: true, trim: true, lowercase: true },
    country: { type: String, required: true, uppercase: true, default: "AR", maxlength: 2 },
    language: { type: String, required: true, lowercase: true, default: "es", maxlength: 10 },
    searchSettings: {
        locationName: { type: String, trim: true, default: "Argentina", maxlength: 120 },
        languageCode: { type: String, trim: true, lowercase: true, default: "es", maxlength: 10 },
        device: { type: String, enum: ["desktop", "mobile"], default: "desktop" },
    },
    competitors: { type: [competitorSchema], default: [] },
}, { timestamps: true });

projectSchema.index({ userId: 1, domain: 1 }, { unique: true });

export default mongoose.model("Project", projectSchema);
