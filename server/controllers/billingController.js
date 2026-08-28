import crypto from "node:crypto";
import User from "../models/User.js";
import Subscription from "../models/Subscription.js";
import { MercadoPagoApiError, createPendingSubscription, getMercadoPagoSubscription } from "../services/mercadoPagoService.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const getOptionalEmail = (value) => {
    if (typeof value !== "string") return null;

    const email = value.trim().toLowerCase();
    return EMAIL_PATTERN.test(email) ? email : null;
};

const getBillingConfig = () => {
    const amount = Number(process.env.PRO_PRICE_ARS);
    const referenceUsd = Number(process.env.PRO_REFERENCE_USD);
    const frontendUrl = process.env.FRONTEND_URL;
    const accessToken = process.env.MP_ACCESS_TOKEN?.trim();

    if (!accessToken || !frontendUrl || !Number.isFinite(amount) || amount <= 0 || !Number.isFinite(referenceUsd) || referenceUsd <= 0) {
        return null;
    }

    try {
        const parsedUrl = new URL(frontendUrl);
        if (parsedUrl.protocol !== "https:") return null;
        const environment = accessToken.startsWith("TEST-") ? "test" : "production";
        return {
            amount,
            referenceUsd,
            frontendUrl: parsedUrl.toString(),
            accessToken,
            environment,
            testPayerEmail: environment === "test"
                ? getOptionalEmail(process.env.MP_TEST_PAYER_EMAIL)
                : null,
        };
    } catch {
        return null;
    }
};

export const getProPlan = (req, res) => {
    const config = getBillingConfig();
    if (!config) {
        return res.status(503).json({ success: false, code: "BILLING_NOT_CONFIGURED" });
    }

    return res.status(200).json({
        success: true,
        plan: {
            amount: config.amount,
            currency: "ARS",
            referenceUsd: config.referenceUsd,
            interval: "month",
        },
    });
};

export const createProSubscription = async (req, res) => {
    const config = getBillingConfig();
    if (!config) {
        return res.status(503).json({ success: false, code: "BILLING_NOT_CONFIGURED" });
    }

    try {
        const user = await User.findById(req.user.id).select("_id email plan");
        if (!user) {
            return res.status(404).json({ success: false, code: "USER_NOT_FOUND" });
        }

        const existing = await Subscription.findOne({
            user: user._id,
            environment: config.environment,
            status: { $in: ["pending", "authorized"] },
        }).sort({ createdAt: -1 });

        if (existing?.status === "authorized") {
            return res.status(409).json({ success: false, code: "ALREADY_SUBSCRIBED" });
        }

        if (existing) {
            return res.status(200).json({ success: true, initPoint: existing.initPoint });
        }

        const externalReference = `rankora:pro:${user._id}:${crypto.randomUUID()}`;
        const remoteSubscription = await createPendingSubscription({
            accessToken: config.accessToken,
            payerEmail: config.testPayerEmail || user.email,
            externalReference,
            frontendUrl: config.frontendUrl,
            amount: config.amount,
            referenceUsd: config.referenceUsd,
        });

        if (!remoteSubscription.id || !remoteSubscription.init_point) {
            console.error("Mercado Pago subscription response missing required identifiers");
            return res.status(502).json({ success: false, code: "INVALID_PROVIDER_RESPONSE" });
        }

        await Subscription.create({
            user: user._id,
            environment: config.environment,
            externalReference,
            mercadoPagoSubscriptionId: remoteSubscription.id,
            status: remoteSubscription.status || "pending",
            initPoint: remoteSubscription.init_point,
            amount: config.amount,
            currency: "ARS",
            referenceUsd: config.referenceUsd,
            nextPaymentDate: remoteSubscription.next_payment_date || null,
        });

        return res.status(201).json({ success: true, initPoint: remoteSubscription.init_point });
    } catch (error) {
        if (error instanceof MercadoPagoApiError) {
            console.error("Mercado Pago subscription creation failed", {
                status: error.status,
                message: error.message,
                testMode: config.accessToken.startsWith("TEST-"),
                usingTestPayerEmail: Boolean(config.testPayerEmail),
            });
            return res.status(502).json({ success: false, code: "PAYMENT_PROVIDER_ERROR" });
        }

        if (error?.code === 11000) {
            return res.status(409).json({ success: false, code: "SUBSCRIPTION_ALREADY_EXISTS" });
        }

        console.error("Pro subscription creation failed:", error.message);
        return res.status(500).json({ success: false, code: "SUBSCRIPTION_CREATION_FAILED" });
    }
};

export const refreshProSubscription = async (req, res) => {
    const config = getBillingConfig();
    if (!config) {
        return res.status(503).json({ success: false, code: "BILLING_NOT_CONFIGURED" });
    }

    try {
        const subscription = await Subscription.findOne({
            user: req.user.id,
            environment: config.environment,
            status: { $in: ["pending", "authorized"] },
        }).sort({ createdAt: -1 });

        if (!subscription) {
            return res.status(404).json({ success: false, code: "SUBSCRIPTION_NOT_FOUND" });
        }

        const remoteSubscription = await getMercadoPagoSubscription({
            accessToken: config.accessToken,
            subscriptionId: subscription.mercadoPagoSubscriptionId,
        });
        const status = remoteSubscription.status || subscription.status;

        await Subscription.updateOne(
            { _id: subscription._id },
            {
                $set: {
                    status,
                    nextPaymentDate: remoteSubscription.next_payment_date || null,
                },
            },
        );

        if (status === "authorized") {
            await User.updateOne({ _id: subscription.user }, { $set: { plan: "pro" } });
        }

        return res.status(200).json({ success: true, status, plan: status === "authorized" ? "pro" : "free" });
    } catch (error) {
        if (error instanceof MercadoPagoApiError) {
            console.error("Mercado Pago subscription refresh failed", { status: error.status, message: error.message });
            return res.status(502).json({ success: false, code: "PAYMENT_PROVIDER_ERROR" });
        }

        console.error("Pro subscription refresh failed:", error.message);
        return res.status(500).json({ success: false, code: "SUBSCRIPTION_REFRESH_FAILED" });
    }
};
