import assert from "node:assert/strict";
import test from "node:test";
import { getIntegrationStatus } from "../services/integrationStatusService.js";

test("reports integration readiness without disclosing credentials", () => {
    const status = getIntegrationStatus({
        MONGODB_URI: "mongodb+srv://private",
        MP_ACCESS_TOKEN: "payment-token",
        MP_WEBHOOK_SECRET: "webhook-secret",
        DATAFORSEO_LOGIN: "login",
        DATAFORSEO_PASSWORD: "password",
        GOOGLE_OAUTH_CLIENT_ID: "id",
        GOOGLE_OAUTH_CLIENT_SECRET: "secret",
        GOOGLE_OAUTH_REDIRECT_URI: "https://api.example.com/callback",
        GOOGLE_TOKEN_ENCRYPTION_KEY: "encryption-key",
        AI_RESULT_ENCRYPTION_KEY: "ai-encryption-key",
        OPENAI_API_KEY: "openai-key",
        GEMINI_API_KEY: "AQ.invalid-browser-key",
        CRON_SECRET: "cron-secret",
    });

    assert.equal(status.database.configured, true);
    assert.equal(status.payments.configured, true);
    assert.equal(status.rankings.configured, true);
    assert.equal(status.googleSearchConsole.configured, true);
    assert.equal(status.aiVisibility.providers.openai, true);
    assert.equal(status.aiVisibility.providers.gemini, false);
    assert.equal(status.jobs.cronConfigured, true);
    assert.equal(JSON.stringify(status).includes("payment-token"), false);
    assert.equal(JSON.stringify(status).includes("private"), false);
});
