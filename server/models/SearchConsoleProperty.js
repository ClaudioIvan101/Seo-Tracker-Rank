import mongoose from "mongoose";

const searchConsolePropertySchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true, unique: true, index: true },
    connectionId: { type: mongoose.Schema.Types.ObjectId, ref: "GoogleConnection", required: true },
    siteUrl: { type: String, required: true, trim: true },
    permissionLevel: { type: String, default: "" },
}, { timestamps: true });

export default mongoose.model("SearchConsoleProperty", searchConsolePropertySchema);
