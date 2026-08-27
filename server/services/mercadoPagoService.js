const MERCADO_PAGO_API_URL = "https://api.mercadopago.com";

export class MercadoPagoApiError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

const parseResponse = async (response) => {
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new MercadoPagoApiError(response.status, payload.message || "Mercado Pago rejected the request");
    }
    return payload;
};

const getHeaders = (accessToken) => {
    const token = accessToken?.trim();
    const headers = {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
    };

    if (token?.startsWith("TEST-")) {
        headers["X-scope"] = "stage";
    }

    return headers;
};

export const createPendingSubscription = async ({
    accessToken,
    payerEmail,
    externalReference,
    frontendUrl,
    amount,
    referenceUsd,
    fetchImpl = fetch,
}) => {
    const body = {
        reason: `Rankora Pro (aprox. USD ${referenceUsd}/mes)`,
        external_reference: externalReference,
        payer_email: payerEmail,
        auto_recurring: {
            frequency: 1,
            frequency_type: "months",
            transaction_amount: amount,
            currency_id: "ARS",
        },
        back_url: new URL("/billing/success", frontendUrl).toString(),
        status: "pending",
    };

    const response = await fetchImpl(`${MERCADO_PAGO_API_URL}/preapproval`, {
        method: "POST",
        headers: getHeaders(accessToken),
        body: JSON.stringify(body),
    });

    return parseResponse(response);
};

export const getMercadoPagoPayment = async ({ accessToken, paymentId, fetchImpl = fetch }) => {
    const response = await fetchImpl(`${MERCADO_PAGO_API_URL}/v1/payments/${encodeURIComponent(paymentId)}`, {
        headers: getHeaders(accessToken),
    });

    return parseResponse(response);
};

export const getMercadoPagoSubscription = async ({ accessToken, subscriptionId, fetchImpl = fetch }) => {
    const response = await fetchImpl(`${MERCADO_PAGO_API_URL}/preapproval/${encodeURIComponent(subscriptionId)}`, {
        headers: getHeaders(accessToken),
    });

    return parseResponse(response);
};
