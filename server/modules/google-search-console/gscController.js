import mongoose from "mongoose";
import GoogleConnection from "../../models/GoogleConnection.js";
import GscMetric from "../../models/GscMetric.js";
import GscSyncRun from "../../models/GscSyncRun.js";
import Project from "../../models/Project.js";
import SearchConsoleProperty from "../../models/SearchConsoleProperty.js";
import { createGoogleAuthorizationUrl, encryptGoogleToken, exchangeGoogleCode, getGoogleAccessToken, listSearchConsoleProperties, propertyCoversProject } from "../../services/googleSearchConsoleService.js";
import { sendApiError, sendApiSuccess } from "../../utils/apiResponse.js";
import { dispatchNextJob } from "../jobs/jobRunner.js";
import { toJobResponse } from "../jobs/jobService.js";
import { consumeOAuthState, createGscSyncJob, createOAuthState, getOwnedProject, GscRequestError } from "./gscService.js";

const getUserId = (req) => req.user?.id || req.user?._id || req.user;
const appUrl = () => process.env.FRONTEND_URL || "http://localhost:5173";
const sendError = (req, res, error) => sendApiError(req, res, { status: error.statusCode || 500, code: error.code || "GSC_FAILED", message: error.statusCode ? error.message : "No pudimos procesar Search Console.", details: error.details });

export const connectGoogle = async (req, res) => {
    try {
        await getOwnedProject({ userId: getUserId(req), projectId: req.query.projectId });
        const state = await createOAuthState({ userId: getUserId(req), projectId: req.query.projectId });
        return res.redirect(302, createGoogleAuthorizationUrl(state));
    } catch (error) { return sendError(req, res, error); }
};

export const googleCallback = async (req, res) => {
    try {
        if (!req.query.code) throw new GscRequestError(400, "OAUTH_CODE_MISSING", "Google no devolvió un código de autorización.");
        const state = await consumeOAuthState(req.query.state);
        const tokens = await exchangeGoogleCode(req.query.code);
        if (!tokens.refresh_token) throw new GscRequestError(409, "GOOGLE_REFRESH_TOKEN_MISSING", "Google no devolvió un token persistente. Reintentá la conexión y aceptá los permisos.");
        await GoogleConnection.findOneAndUpdate(
            { userId: state.userId },
            { $set: { refreshToken: encryptGoogleToken(tokens.refresh_token), scopes: tokens.scope?.split(" ") || [], status: "connected", lastError: "", connectedAt: new Date() } },
            { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
        );
        return res.redirect(302, `${appUrl()}/seo/google?connected=1&projectId=${encodeURIComponent(state.projectId.toString())}`);
    } catch (error) {
        console.error("Google OAuth callback failed:", error.message);
        return res.redirect(302, `${appUrl()}/seo/google?gscError=${encodeURIComponent(error.code || "CONNECT_FAILED")}`);
    }
};

export const listProperties = async (req, res) => {
    try {
        const project = await getOwnedProject({ userId: getUserId(req), projectId: req.query.projectId });
        const connection = await GoogleConnection.findOne({ userId: getUserId(req), status: "connected" }).select("+refreshToken");
        if (!connection) throw new GscRequestError(409, "GSC_NOT_CONNECTED", "Conectá una cuenta de Google primero.");
        const entries = await listSearchConsoleProperties(await getGoogleAccessToken(connection));
        return sendApiSuccess(req, res, { properties: entries.filter((entry) => propertyCoversProject(entry.siteUrl, project.url)).map((entry) => ({ siteUrl: entry.siteUrl, permissionLevel: entry.permissionLevel })) });
    } catch (error) { return sendError(req, res, error); }
};

export const selectProperty = async (req, res) => {
    try {
        const project = await getOwnedProject({ userId: getUserId(req), projectId: req.body?.projectId });
        const connection = await GoogleConnection.findOne({ userId: getUserId(req), status: "connected" }).select("+refreshToken");
        if (!connection) throw new GscRequestError(409, "GSC_NOT_CONNECTED", "Conectá una cuenta de Google primero.");
        const siteUrl = String(req.body?.siteUrl || "");
        if (!propertyCoversProject(siteUrl, project.url)) throw new GscRequestError(400, "GSC_PROPERTY_MISMATCH", "La propiedad elegida no cubre el dominio del proyecto.");
        const providerProperties = await listSearchConsoleProperties(await getGoogleAccessToken(connection));
        const providerProperty = providerProperties.find((entry) => entry.siteUrl === siteUrl);
        if (!providerProperty) throw new GscRequestError(403, "GSC_PROPERTY_FORBIDDEN", "No tenés acceso a esa propiedad de Search Console.");
        const property = await SearchConsoleProperty.findOneAndUpdate({ projectId: project._id }, { $set: { userId: getUserId(req), projectId: project._id, connectionId: connection._id, siteUrl, permissionLevel: providerProperty.permissionLevel || "" } }, { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true });

        return sendApiSuccess(req, res, { property });
    } catch (error) { return sendError(req, res, error); }
};

export const syncGsc = async (req, res) => {
    try {
        const { job, run, reused } = await createGscSyncJob({ userId: getUserId(req), projectId: req.body?.projectId });
        if (job.status === "queued") dispatchNextJob();
        return sendApiSuccess(req, res, { job: toJobResponse(job), run, reused }, reused ? 200 : 202);
    } catch (error) { return sendError(req, res, error); }
};

export const getGscOverview = async (req, res) => {
    try {
        const project = await getOwnedProject({ userId: getUserId(req), projectId: req.query.projectId });
        const property = await SearchConsoleProperty.findOne({ projectId: project._id, userId: getUserId(req) }).lean();
        const connection = await GoogleConnection.findOne({ userId: getUserId(req), status: "connected" }).select("email status connectedAt").lean();
        const run = await GscSyncRun.findOne({ projectId: project._id, userId: getUserId(req), status: "completed" }).sort({ capturedAt: -1 }).lean();
        const metrics = run ? await GscMetric.find({ syncRunId: run._id }).sort({ impressions: -1 }).lean() : [];
        const byKind = (kind) => metrics.filter((metric) => metric.kind === kind);
        return sendApiSuccess(req, res, {
            connection: connection ? { email: connection.email, status: connection.status, connectedAt: connection.connectedAt } : null,
            property: property ? { siteUrl: property.siteUrl, permissionLevel: property.permissionLevel } : null,
            run: run ? { id: run._id, status: run.status, startDate: run.startDate, endDate: run.endDate, capturedAt: run.capturedAt, error: run.safeError || null } : null,
            daily: byKind("daily"), queries: byKind("query").slice(0, 100), pages: byKind("page").slice(0, 100), queryPages: byKind("query_page").slice(0, 100), queryContexts: byKind("query_context").slice(0, 100),
        });
    } catch (error) { return sendError(req, res, error); }
};

export const disconnectGoogle = async (req, res) => {
    if (!mongoose.isValidObjectId(req.body?.projectId)) return sendApiError(req, res, { status: 400, code: "INVALID_PROJECT", message: "Proyecto inválido." });
    const project = await Project.findOne({ _id: req.body.projectId, userId: getUserId(req) });
    if (!project) return sendApiError(req, res, { status: 404, code: "PROJECT_NOT_FOUND", message: "Proyecto no encontrado." });
    await SearchConsoleProperty.deleteOne({ projectId: project._id, userId: getUserId(req) });
    return sendApiSuccess(req, res, { disconnected: true });
};
