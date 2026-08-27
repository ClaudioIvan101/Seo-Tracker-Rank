import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema({
    mercadoPagoPaymentId: { type: String, required: true, unique: true, immutable: true },
    subscription: { type: mongoose.Schema.Types.ObjectId, ref: "Subscription", required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    status: { type: String, required: true },
    amount: { type: Number, default: null },
    currency: { type: String, default: null },
    paidAt: { type: Date, default: null },
}, { timestamps: true });

const Payment = mongoose.model("Payment", paymentSchema);

export default Payment;
