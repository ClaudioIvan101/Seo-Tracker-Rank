import mongoose from "mongoose";
import Analysis from "../models/Analysis.js";
import Job from "../models/Job.js";
import PageAudit from "../models/PageAudit.js";
import { sendApiError, sendApiSuccess } from "../utils/apiResponse.js";
import { createPageAuditJob, JobRequestError } from "../modules/jobs/jobCreationService.js";
import { dispatchNextJob } from "../modules/jobs/jobRunner.js";

const getUserId = (req) => req.user?.id || req.user?._id || req.user;
const emptyCategories = { seo: 0, performance: 0, accessibility: 0, bestPractices: 0 };
const emptyIssueSummary = { critical: 0, warning: 0, info: 0 };

// Existing reports use the Analysis payload. Jobs intentionally adapt to that
// shape while old Analysis documents remain readable without a data migration.
const jobAsAnalysis = (job, audit) => ({
    _id: job._id,
    url: job.payload.url,
    finalUrl: audit?.finalUrl || "",
    httpStatus: audit?.httpStatus || 0,
    contentType: audit?.contentType || "",
    scope: "page",
    pagesDiscovered: job.status === "completed" ? 1 : 0,
    pagesAudited: job.status === "completed" ? 1 : 0,
    overallScore: audit?.overallScore ?? null,
    scoringStatus: job.status === "completed" ? "completed" : "pending",
    categories: audit?.categories || emptyCategories,
    issueSummary: audit?.issueSummary || emptyIssueSummary,
    metaData: audit?.metaData || {},
    headings: audit?.headings || {},
    links: audit?.links || {},
    images: audit?.images || {},
    keywords: [],
    issues: audit?.issues || [],
    loadTime: audit?.loadTime || 0,
    pageSize: audit?.pageSize || 0,
    wordCount: audit?.wordCount || 0,
    status: job.status,
    startedAt: job.startedAt,
    completedAt: job.completedAt,
    createdAt: job.createdAt,
    error: job.safeError || "",
});

const sendJobCreationError = (req, res, error) => sendApiError(req, res, {
    status: error.statusCode || 500,
    code: error.code || "JOB_CREATION_FAILED",
    message: error.statusCode ? error.message : "No pudimos iniciar la auditoría.",
    details: error.details,
});

export const analyzeUrl = async (req, res) => {
    try {
        const { scope = "page" } = req.body || {};
        if (scope !== "page") {
            return sendApiError(req, res, {
                status: 400,
                code: "FEATURE_UNAVAILABLE",
                message: "La auditoría de sitio se habilitará en el siguiente bloque.",
            });
        }
        const { job, reused } = await createPageAuditJob({
            userId: getUserId(req),
            projectId: req.body?.projectId,
            url: req.body?.url,
        });
        if (job.status === "queued") dispatchNextJob();
        return sendApiSuccess(req, res, {
            // `analysisId` is retained until every client uses /api/jobs.
            analysisId: job._id,
            jobId: job._id,
            status: job.status,
            reused,
        }, reused ? 200 : 202);
    } catch (error) {
        if (error instanceof JobRequestError) return sendJobCreationError(req, res, error);
        console.error("Analysis job creation failed:", error.message);
        return sendJobCreationError(req, res, error);
    }
};

export const getAnalyses = async (req, res) => {
    try {
        const userId = getUserId(req);
        const { projectId } = req.query;
        if (!projectId || !mongoose.isValidObjectId(projectId)) {
            return sendApiError(req, res, { status: 400, code: "INVALID_PROJECT", message: "Proyecto inválido." });
        }

        const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
        const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
        // Both sources are bounded because this is a compatibility endpoint.
        // New module-specific lists will replace this after the migration.
        const candidateLimit = Math.min(page * limit, 100);
        const query = { userId, projectId };
        const [legacy, jobs, legacyTotal, jobTotal] = await Promise.all([
            Analysis.find(query).sort({ createdAt: -1 }).limit(candidateLimit),
            Job.find({ ...query, type: "page_audit" }).sort({ createdAt: -1 }).limit(candidateLimit),
            Analysis.countDocuments(query),
            Job.countDocuments({ ...query, type: "page_audit" }),
        ]);
        const audits = await PageAudit.find({ jobId: { $in: jobs.map((job) => job._id) }, userId });
        const auditsByJobId = new Map(audits.map((audit) => [audit.jobId.toString(), audit]));
        const analyses = [...legacy, ...jobs.map((job) => jobAsAnalysis(job, auditsByJobId.get(job._id.toString())))]
            .sort((left, right) => new Date(right.createdAt) - new Date(left.createdAt))
            .slice((page - 1) * limit, page * limit);
        const total = legacyTotal + jobTotal;

        return sendApiSuccess(req, res, {
            analyses,
            pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
        });
    } catch (error) {
        console.error("Error getting analyses:", error.message);
        return sendApiError(req, res, { status: 500, code: "ANALYSES_LOAD_FAILED", message: "No pudimos cargar los análisis." });
    }
};

export const getAnalysisById = async (req, res) => {
    try {
        const userId = getUserId(req);
        if (!mongoose.isValidObjectId(req.params.id)) {
            return sendApiError(req, res, { status: 404, code: "ANALYSIS_NOT_FOUND", message: "Análisis no encontrado." });
        }

        const legacy = await Analysis.findOne({ _id: req.params.id, userId });
        if (legacy) return sendApiSuccess(req, res, { analysis: legacy });

        const job = await Job.findOne({ _id: req.params.id, userId, type: "page_audit" });
        if (!job) return sendApiError(req, res, { status: 404, code: "ANALYSIS_NOT_FOUND", message: "Análisis no encontrado." });
        const audit = await PageAudit.findOne({ jobId: job._id, userId });
        return sendApiSuccess(req, res, { analysis: jobAsAnalysis(job, audit) });
    } catch (error) {
        console.error("Error getting analysis by id:", error.message);
        return sendApiError(req, res, { status: 500, code: "ANALYSIS_LOAD_FAILED", message: "No pudimos cargar el análisis." });
    }
};

export const deleteAnalysis = async (req, res) => {
    try {
        const userId = getUserId(req);
        if (!mongoose.isValidObjectId(req.params.id)) {
            return sendApiError(req, res, { status: 404, code: "ANALYSIS_NOT_FOUND", message: "Análisis no encontrado." });
        }

        const legacy = await Analysis.findOne({ _id: req.params.id, userId });
        if (legacy) {
            await legacy.deleteOne();
            return sendApiSuccess(req, res, { message: "Análisis eliminado." });
        }

        const job = await Job.findOne({ _id: req.params.id, userId, type: "page_audit" });
        if (!job) return sendApiError(req, res, { status: 404, code: "ANALYSIS_NOT_FOUND", message: "Análisis no encontrado." });
        if (["queued", "running"].includes(job.status)) {
            return sendApiError(req, res, { status: 409, code: "JOB_RUNNING", message: "No podés eliminar una auditoría que está en curso." });
        }
        await Promise.all([PageAudit.deleteOne({ jobId: job._id, userId }), job.deleteOne()]);
        return sendApiSuccess(req, res, { message: "Análisis eliminado." });
    } catch (error) {
        console.error("Error deleting analysis:", error.message);
        return sendApiError(req, res, { status: 500, code: "ANALYSIS_DELETE_FAILED", message: "No pudimos eliminar el análisis." });
    }
};
