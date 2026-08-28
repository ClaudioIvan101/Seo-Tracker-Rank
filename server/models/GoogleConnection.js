import mongoose from "mongoose";

const encryptedTokenSchema = new mongoose.Schema({
    ciphertext: { type: String, required: true },
    iv: { type: String, required: true },
    authTag: { type: String, required: true },
}, { _id: false });

const googleConnectionSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true, index: true },
    email: { type: String, default: "", trim: true, lowercase: true },
    refreshToken: { type: encryptedTokenSchema, required: true, select: false },
    scopes: { type: [String], default: [] },
    status: { type: String, enum: ["connected", "revoked"], default: "connected" },
    connectedAt: { type: Date, default: Date.now },
    lastError: { type: String, default: "" },
}, { timestamps: true });

export default mongoose.model("GoogleConnection", googleConnectionSchema);
