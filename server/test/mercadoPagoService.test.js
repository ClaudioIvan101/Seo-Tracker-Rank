import assert from "node:assert/strict";
import test from "node:test";
import { createPendingSubscription } from "../services/mercadoPagoService.js";

test("creates an ARS pending subscription with a server-generated checkout return URL", async () => {
    let request;
    const result = await createPendingSubscription({
        accessToken: "TEST-access-token",
        user: { email: "buyer@testuser.com" },
        externalReference: "rankora:pro:user:reference",
        frontendUrl: "https://rankora.example",
        amount: 26600,
        referenceUsd: 19,
        fetchImpl: async (url, options) => {
            request = { url, options };
            return new Response(JSON.stringify({ id: "preapproval-1", init_point: "https://checkout.example" }), { status: 201 });
        },
    });

    assert.equal(request.url, "https://api.mercadopago.com/preapproval");
    assert.equal(request.options.headers["X-scope"], "stage");
    assert.equal(request.options.headers.Authorization, "Bearer TEST-access-token");

    const body = JSON.parse(request.options.body);
    assert.equal(body.payer_email, "buyer@testuser.com");
    assert.equal(body.external_reference, "rankora:pro:user:reference");
    assert.equal(body.auto_recurring.transaction_amount, 26600);
    assert.equal(body.auto_recurring.currency_id, "ARS");
    assert.equal(body.back_url, "https://rankora.example/billing/success");
    assert.equal(body.status, "pending");
    assert.equal(result.id, "preapproval-1");
});
