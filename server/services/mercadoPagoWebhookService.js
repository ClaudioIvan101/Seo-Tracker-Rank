import crypto from "node:crypto";

const SIGNATURE_PATTERN = /^[a-f0-9]{64}$/i;

const getSingleValue = (value) => Array.isArray(value) ? value[0] : value;

const parseSignature = (header) => {
    if (typeof header !== "string") return null;

    const parts = new Map();
    for (const segment of header.split(",")) {
        const separator = segment.indexOf("=");
        if (separator === -1) continue;

        const key = segment.slice(0, separator).trim();
        const value = segment.slice(separator + 1).trim();
        if (key && value) parts.set(key, value);
    }

    const timestamp = parts.get("ts");
    const signature = parts.get("v1");
    return timestamp && signature ? { timestamp, signature } : null;
};

export const validateMercadoPagoWebhook = ({ xSignature, xRequestId, dataId, secret }) => {
    const signature = parseSignature(getSingleValue(xSignature));
    const requestId = getSingleValue(xRequestId);
    const resourceId = getSingleValue(dataId);

    if (!secret || !signature || typeof requestId !== "string" || !resourceId) {
        return false;
    }

    if (!SIGNATURE_PATTERN.test(signature.signature)) {
        return false;
    }

    // Mercado Pago signs this exact manifest with HMAC SHA-256.
    const manifest = `id:${resourceId};request-id:${requestId};ts:${signature.timestamp};`;
    const expected = crypto.createHmac("sha256", secret).update(manifest).digest("hex");
    const received = Buffer.from(signature.signature, "hex");
    const calculated = Buffer.from(expected, "hex");

    return received.length === calculated.length && crypto.timingSafeEqual(received, calculated);
};
