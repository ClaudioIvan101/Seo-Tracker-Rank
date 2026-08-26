import mongoose from "mongoose";

const rankEntryScheme = new mongoose.Schema({
    position: { type: Number, default: null },
    page: { type: Number, default: null },
    date: { type: Date, required: true },
    title: { type: String, default: "" },
    snippet: { type: String, default: "" }
}, { _id: false });

const competitorSchema = new mongoose.Schema({
    domain: { type: String, required: true },
    position: { type: Number, required: true },
    title: { type: String, default: "" },
    snippet: { type: String, default: "" }
}, { _id: false });

const keywordTrackingSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    keyword: {
        type: String,
        required: true,
        trim: true,
        lowercase: true
    },
    url: {
        type: String,
        required: true,
        trim: true
    },
    domain: {
        type: String,
        required: true
    },
    currentPosition: {
        type: Number,
        default: null
    },
    currentPage: {
        type: Number,
        default: null
    },
    bestPosition: {
        type: Number,
        default: null
    },
    positionChange: {
        type: Number,
        default: 0
    },
    rankHistory: [rankEntryScheme],
    competitors: [competitorSchema],
    active: { type: Boolean, default: true },
    lastChecked: { type: Date, default: null },
    status: { type: String, enum: ["pending", "checking", "completed", "failed"], default: "pending" }
}, { timestamps: true });

keywordTrackingSchema.index({ userId: 1, keyword: 1, domain: 1 }, { unique: true });

export default mongoose.model("KeywordTracking", keywordTrackingSchema);
