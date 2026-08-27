import assert from "node:assert/strict";
import crypto from "node:crypto";
import test from "node:test";
import { validateMercadoPagoWebhook } from "../services/mercadoPagoWebhookService.js";

const secret = "test-webhook-secret";
const requestId = "d8a4a7b8-e9bc-42ca-a6b8-d6b5fe0d3995";
const dataId = "123456";
const timestamp = "1742505638683";
const manifest = `id:${dataId};request-id:${requestId};ts:${timestamp};`;
const signature = crypto.createHmac("sha256", secret).update(manifest).digest("hex");

test("accepts a Mercado Pago HMAC signature", () => {
    assert.equal(validateMercadoPagoWebhook({
        xSignature: `ts=${timestamp},v1=${signature}`,
        xRequestId: requestId,
        dataId,
        secret,
    }), true);
});

test("rejects a changed resource id", () => {
    assert.equal(validateMercadoPagoWebhook({
        xSignature: `ts=${timestamp},v1=${signature}`,
        xRequestId: requestId,
        dataId: "654321",
        secret,
    }), false);
});

test("rejects missing signature values", () => {
    assert.equal(validateMercadoPagoWebhook({
        xSignature: "ts=1742505638683",
        xRequestId: requestId,
        dataId,
        secret,
    }), false);
});
