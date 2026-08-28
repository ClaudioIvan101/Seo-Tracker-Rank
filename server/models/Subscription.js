import mongoose from "mongoose";

const subscriptionSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    environment: { type: String, enum: ["test", "production"], required: true, index: true },
    externalReference: { type: String, required: true, unique: true, immutable: true },
    mercadoPagoSubscriptionId: { type: String, unique: true, sparse: true },
    status: { type: String, required: true, default: "pending" },
    initPoint: { type: String, required: true },
    amount: { type: Number, required: true, min: 1 },
    currency: { type: String, required: true, enum: ["ARS"] },
    referenceUsd: { type: Number, required: true, min: 1 },
    nextPaymentDate: { type: Date, default: null },
    lastPaymentAt: { type: Date, default: null },
}, { timestamps: true });

subscriptionSchema.index({ user: 1, environment: 1, status: 1 });

const Subscription = mongoose.model("Subscription", subscriptionSchema);

export default Subscription;
