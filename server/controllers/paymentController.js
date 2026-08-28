import { validateMercadoPagoWebhook } from "../services/mercadoPagoWebhookService.js";
import Payment from "../models/Payment.js";
import Subscription from "../models/Subscription.js";
import User from "../models/User.js";
import { MercadoPagoApiError, getMercadoPagoPayment, getMercadoPagoSubscription } from "../services/mercadoPagoService.js";

const getWebhookType = (req) => req.body?.type || req.query.type;
const getWebhookResourceId = (req) => req.query["data.id"] || req.body?.data?.id;

const syncSubscription = async (subscriptionId) => {
    const remoteSubscription = await getMercadoPagoSubscription({
        accessToken: process.env.MP_ACCESS_TOKEN,
        subscriptionId,
    });

    const subscription = await Subscription.findOneAndUpdate(
        { mercadoPagoSubscriptionId: String(remoteSubscription.id) },
        {
            $set: {
                status: remoteSubscription.status,
                nextPaymentDate: remoteSubscription.next_payment_date || null,
            },
        },
        { returnDocument: 'after' },
    );

    // A preapproval becomes authorized once Mercado Pago has accepted the
    // subscription. This must grant the product even before a separate
    // payment notification is received.
    if (subscription && remoteSubscription.status === "authorized") {
        await User.updateOne({ _id: subscription.user }, { $set: { plan: "pro" } });
    }
};

const syncPayment = async (paymentId) => {
    const remotePayment = await getMercadoPagoPayment({
        accessToken: process.env.MP_ACCESS_TOKEN,
        paymentId,
    });

    const subscription = await Subscription.findOne({ externalReference: remotePayment.external_reference });
    if (!subscription) return;

    const paymentStatus = remotePayment.status || "unknown";
    const paidAt = remotePayment.date_approved || remotePayment.date_created || null;

    await Payment.findOneAndUpdate(
        { mercadoPagoPaymentId: String(remotePayment.id) },
        {
            $set: {
                subscription: subscription._id,
                user: subscription.user,
                status: paymentStatus,
                amount: remotePayment.transaction_amount ?? null,
                currency: remotePayment.currency_id || null,
                paidAt,
            },
        },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
    );

    if (paymentStatus === "approved") {
        await Promise.all([
            User.updateOne({ _id: subscription.user }, { $set: { plan: "pro" } }),
            Subscription.updateOne(
                { _id: subscription._id },
                { $set: { lastPaymentAt: paidAt } },
            ),
        ]);
    }
};

export const receiveMercadoPagoWebhook = async (req, res) => {
    const secret = process.env.MP_WEBHOOK_SECRET;

    if (!secret) {
        console.error("Mercado Pago webhook received without MP_WEBHOOK_SECRET configured");
        return res.status(503).json({ success: false, code: "WEBHOOK_NOT_CONFIGURED" });
    }

    const isValid = validateMercadoPagoWebhook({
        xSignature: req.headers["x-signature"],
        xRequestId: req.headers["x-request-id"],
        dataId: getWebhookResourceId(req),
        secret,
    });

    if (!isValid) {
        return res.status(401).json({ success: false, code: "INVALID_WEBHOOK_SIGNATURE" });
    }

    if (!process.env.MP_ACCESS_TOKEN) {
        console.error("Mercado Pago webhook received without MP_ACCESS_TOKEN configured");
        return res.status(503).json({ success: false, code: "BILLING_NOT_CONFIGURED" });
    }

    try {
        const resourceId = getWebhookResourceId(req);
        const type = getWebhookType(req);

        if (type === "subscription_preapproval") {
            await syncSubscription(resourceId);
        } else if (type === "payment") {
            await syncPayment(resourceId);
        }

        return res.status(200).json({ success: true, received: true });
    } catch (error) {
        if (error instanceof MercadoPagoApiError) {
            console.error(`Mercado Pago webhook resource lookup failed with status ${error.status}`);
        } else {
            console.error("Mercado Pago webhook processing failed:", error.message);
        }

        return res.status(500).json({ success: false, code: "WEBHOOK_PROCESSING_FAILED" });
    }
};
