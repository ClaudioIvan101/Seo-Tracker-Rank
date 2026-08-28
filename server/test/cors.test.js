import assert from "node:assert/strict";
import test from "node:test";
import { getAllowedOrigins, isOriginAllowed } from "../config/cors.js";

test("allows only configured browser origins in production", () => {
    const originalEnvironment = process.env.NODE_ENV;
    const originalOrigins = process.env.CORS_ORIGINS;
    process.env.NODE_ENV = "production";
    process.env.CORS_ORIGINS = "https://seo-track-client.vercel.app, https://staging.example.com";

    assert.deepEqual([...getAllowedOrigins()], ["https://seo-track-client.vercel.app", "https://staging.example.com"]);
    assert.equal(isOriginAllowed("https://seo-track-client.vercel.app"), true);
    assert.equal(isOriginAllowed("https://untrusted.example"), false);
    assert.equal(isOriginAllowed(undefined), true);

    process.env.NODE_ENV = originalEnvironment;
    if (originalOrigins === undefined) delete process.env.CORS_ORIGINS;
    else process.env.CORS_ORIGINS = originalOrigins;
});
