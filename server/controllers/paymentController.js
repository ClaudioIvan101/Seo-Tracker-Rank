import { validateMercadoPagoWebhook } from "../services/mercadoPagoWebhookService.js";

export const receiveMercadoPagoWebhook = (req, res) => {
    const secret = process.env.MP_WEBHOOK_SECRET;

    if (!secret) {
        console.error("Mercado Pago webhook received without MP_WEBHOOK_SECRET configured");
        return res.status(503).json({ success: false, code: "WEBHOOK_NOT_CONFIGURED" });
    }

    const isValid = validateMercadoPagoWebhook({
        xSignature: req.headers["x-signature"],
        xRequestId: req.headers["x-request-id"],
        dataId: req.query["data.id"],
        secret,
    });

    if (!isValid) {
        return res.status(401).json({ success: false, code: "INVALID_WEBHOOK_SIGNATURE" });
    }

    // A payment-to-user mapping will be added with Checkout Pro before plans change here.
    return res.status(200).json({ success: true, received: true });
};
