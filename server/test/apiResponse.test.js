import assert from "node:assert/strict";
import test from "node:test";
import { sendApiError, sendApiSuccess } from "../utils/apiResponse.js";

const createResponse = () => ({
    statusCode: null,
    body: null,
    status(status) {
        this.statusCode = status;
        return this;
    },
    json(body) {
        this.body = body;
        return this;
    },
});

test("returns a stable error envelope with the request id", () => {
    const res = createResponse();
    sendApiError({ requestId: "request-123" }, res, {
        status: 503,
        code: "DATABASE_UNAVAILABLE",
        message: "La base de datos no está disponible.",
    });

    assert.equal(res.statusCode, 503);
    assert.deepEqual(res.body, {
        success: false,
        message: "La base de datos no está disponible.",
        error: { code: "DATABASE_UNAVAILABLE" },
        requestId: "request-123",
    });
});

test("keeps successful envelopes compatible while adding the request id", () => {
    const res = createResponse();
    sendApiSuccess({ requestId: "request-456" }, res, { project: { id: "project-1" } }, 201);

    assert.equal(res.statusCode, 201);
    assert.deepEqual(res.body, {
        success: true,
        project: { id: "project-1" },
        requestId: "request-456",
    });
});
