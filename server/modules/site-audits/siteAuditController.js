import mongoose from "mongoose";
import CrawlPage from "../../models/CrawlPage.js";
import Job from "../../models/Job.js";
import PageAudit from "../../models/PageAudit.js";
import Project from "../../models/Project.js";
import SiteAuditRun from "../../models/SiteAuditRun.js";
import { sendApiError, sendApiSuccess } from "../../utils/apiResponse.js";
import { dispatchNextJob } from "../jobs/jobRunner.js";
import { cancelSiteAuditRun, createSiteAuditRun, SiteAuditRequestError } from "./siteAuditService.js";

const getUserId = (req) => req.user?.id || req.user?._id || req.user;
const runResponse = (run, jobId = null) => ({
    id: run._id,
    jobId,
    status: run.status,
    rootUrl: run.rootUrl,
    source: run.source,
    capturedAt: run.capturedAt,
    pages: {
        discovered: run.pagesDiscovered,
        selected: run.pagesSelected,
        audited: run.pagesAudited,
        failed: run.pagesFailed,
        excluded: run.pagesExcluded,
    },
    error: run.safeError || null,
    createdAt: run.createdAt,
    completedAt: run.completedAt,
});

const sendRequestError = (req, res, error) => sendApiError(req, res, {
    status: error.statusCode || 500,
    code: error.code || "SITE_AUDIT_CREATE_FAILED",
    message: error.statusCode ? error.message : "No pudimos iniciar la auditoría de sitio.",
    details: error.details,
});

export const createSiteAudit = async (req, res) => {
    try {
        const { run, job, reused } = await createSiteAuditRun({ userId: getUserId(req), projectId: req.body?.projectId });
        if (job?.status === "queued") dispatchNextJob();
        return sendApiSuccess(req, res, { run: runResponse(run, job?._id || null), reused }, reused ? 200 : 202);
    } catch (error) {
        if (error instanceof SiteAuditRequestError) return sendRequestError(req, res, error);
        console.error("Site audit creation failed:", error.message);
        return sendRequestError(req, res, error);
    }
};

export const cancelSiteAudit = async (req, res) => {
    try {
        const run = await cancelSiteAuditRun({ userId: getUserId(req), runId: req.params.runId });
        return sendApiSuccess(req, res, { run: runResponse(run) });
    } catch (error) {
        if (error instanceof SiteAuditRequestError) return sendRequestError(req, res, error);
        console.error("Site audit cancellation failed:", error.message);
        return sendRequestError(req, res, error);
    }
};

export const getLatestSiteAudit = async (req, res) => {
    const { projectId } = req.query;
    if (!projectId || !mongoose.isValidObjectId(projectId)) return sendApiError(req, res, { status: 400, code: "INVALID_PROJECT", message: "Proyecto inválido." });
    const run = await SiteAuditRun.findOne({ projectId, userId: getUserId(req) }).sort({ createdAt: -1 });
    if (!run) return sendApiSuccess(req, res, { run: null });
    const job = await Job.findOne({ siteAuditRunId: run._id, type: "site_discovery" }).select("_id");
    return sendApiSuccess(req, res, { run: runResponse(run, job?._id || null) });
};

export const getSiteAudit = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.runId)) return sendApiError(req, res, { status: 404, code: "SITE_AUDIT_NOT_FOUND", message: "Auditoría de sitio no encontrada." });
    const run = await SiteAuditRun.findOne({ _id: req.params.runId, userId: getUserId(req) });
    if (!run) return sendApiError(req, res, { status: 404, code: "SITE_AUDIT_NOT_FOUND", message: "Auditoría de sitio no encontrada." });
    const job = await Job.findOne({ siteAuditRunId: run._id, type: "site_discovery" }).select("_id");
    return sendApiSuccess(req, res, { run: runResponse(run, job?._id || null) });
};

export const getSiteAuditPages = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.runId)) return sendApiError(req, res, { status: 404, code: "SITE_AUDIT_NOT_FOUND", message: "Auditoría de sitio no encontrada." });
    const run = await SiteAuditRun.findOne({ _id: req.params.runId, userId: getUserId(req) }).select("_id");
    if (!run) return sendApiError(req, res, { status: 404, code: "SITE_AUDIT_NOT_FOUND", message: "Auditoría de sitio no encontrada." });
    const pages = await CrawlPage.find({ siteAuditRunId: run._id, userId: getUserId(req) })
        .sort({ createdAt: 1 })
        .populate("pageAuditId", "overallScore issueSummary performanceData")
        .lean();
    return sendApiSuccess(req, res, {
        pages: pages.map((page) => ({
            id: page._id,
            url: page.url,
            source: page.source,
            status: page.status,
            exclusionReason: page.exclusionReason || null,
            canonicalUrl: page.canonicalUrl || null,
            httpStatus: page.httpStatus || null,
            indexable: page.indexable,
            capturedAt: page.capturedAt,
            score: page.pageAuditId?.overallScore ?? null,
            issueSummary: page.pageAuditId?.issueSummary || null,
            performance: page.pageAuditId?.performanceData || null,
        })),
    });
};

export const getSiteAuditIssues = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.runId)) return sendApiError(req, res, { status: 404, code: "SITE_AUDIT_NOT_FOUND", message: "Auditoría de sitio no encontrada." });
    const run = await SiteAuditRun.findOne({ _id: req.params.runId, userId: getUserId(req) }).select("_id");
    if (!run) return sendApiError(req, res, { status: 404, code: "SITE_AUDIT_NOT_FOUND", message: "Auditoría de sitio no encontrada." });
    const audits = await PageAudit.find({ siteAuditRunId: run._id, userId: getUserId(req) }).select("url issues").lean();
    const grouped = new Map();
    for (const audit of audits) {
        for (const issue of audit.issues) {
            const entry = grouped.get(issue.code) || { ...issue, affectedPages: 0, examples: [] };
            entry.affectedPages += 1;
            if (entry.examples.length < 3) entry.examples.push({ url: audit.url, evidence: issue.evidence || null });
            grouped.set(issue.code, entry);
        }
    }
    return sendApiSuccess(req, res, { issues: [...grouped.values()].sort((left, right) => right.affectedPages - left.affectedPages) });
};

export const getSiteAuditPage = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.runId) || !mongoose.isValidObjectId(req.params.pageId)) return sendApiError(req, res, { status: 404, code: "PAGE_NOT_FOUND", message: "Página no encontrada." });
    const page = await CrawlPage.findOne({ _id: req.params.pageId, siteAuditRunId: req.params.runId, userId: getUserId(req) });
    if (!page) return sendApiError(req, res, { status: 404, code: "PAGE_NOT_FOUND", message: "Página no encontrada." });
    const audit = page.pageAuditId ? await PageAudit.findOne({ _id: page.pageAuditId, userId: getUserId(req) }) : null;
    return sendApiSuccess(req, res, { page, audit });
};
