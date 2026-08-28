import crypto from "node:crypto";
import mongoose from "mongoose";
import { getJobLimits } from "../../config/planLimits.js";
import Job from "../../models/Job.js";
import Keyword from "../../models/Keyword.js";
import Project from "../../models/Project.js";
import User from "../../models/User.js";
import { createIdempotencyKey } from "../jobs/jobService.js";

export class RankingRequestError extends Error {
    constructor(statusCode, code, message, details = {}) {
        super(message);
        this.statusCode = statusCode;
        this.code = code;
        this.details = details;
    }
}

const getOwnedProject = async ({ userId, projectId }) => {
    if (!mongoose.isValidObjectId(projectId)) throw new RankingRequestError(400, "INVALID_PROJECT", "Proyecto inválido.");
    const project = await Project.findOne({ _id: projectId, userId });
    if (!project) throw new RankingRequestError(404, "PROJECT_NOT_FOUND", "Proyecto no encontrado.");
    return project;
};

export const createKeyword = async ({ userId, projectId, phrase }) => {
    const normalized = String(phrase || "").trim().toLowerCase();
    if (!normalized || normalized.length > 180) throw new RankingRequestError(400, "INVALID_KEYWORD", "Ingresá una keyword de hasta 180 caracteres.");
    const [project, user] = await Promise.all([getOwnedProject({ userId, projectId }), User.findById(userId).select("plan")]);
    const limit = getJobLimits("rank_check").maxKeywords[user?.plan] || getJobLimits("rank_check").maxKeywords.free;
    const count = await Keyword.countDocuments({ projectId: project._id, active: true });
    if (count >= limit) throw new RankingRequestError(403, "KEYWORD_LIMIT_REACHED", `Tu plan permite hasta ${limit} keywords activas.`, { limit });
    try {
        const keyword = await Keyword.create({ userId, projectId: project._id, phrase: normalized });
        return { keyword, project };
    } catch (error) {
        if (error?.code === 11000) throw new RankingRequestError(409, "KEYWORD_EXISTS", "Esa keyword ya está siendo monitoreada para este proyecto.");
        throw error;
    }
};

export const createRankingJob = async ({ userId, keywordId, now = new Date() }) => {
    if (!mongoose.isValidObjectId(keywordId)) throw new RankingRequestError(404, "KEYWORD_NOT_FOUND", "Keyword no encontrada.");
    const keyword = await Keyword.findOne({ _id: keywordId, userId, active: true });
    if (!keyword) throw new RankingRequestError(404, "KEYWORD_NOT_FOUND", "Keyword no encontrada.");
    const project = await Project.findOne({ _id: keyword.projectId, userId }).select("url");
    if (!project) throw new RankingRequestError(404, "PROJECT_NOT_FOUND", "Proyecto no encontrado.");
    const limits = getJobLimits("rank_check");
    const idempotencyKey = createIdempotencyKey({ projectId: project._id, type: "rank_check", url: keyword._id.toString(), now, windowMs: limits.idempotencyWindowMs });
    const existing = await Job.findOne({ projectId: project._id, type: "rank_check", idempotencyKey });
    if (existing) return { keyword, job: existing, reused: true };
    const job = await Job.create({
        type: "rank_check",
        userId,
        projectId: project._id,
        payload: { url: project.url, keywordId: keyword._id },
        idempotencyKey,
        maxAttempts: limits.maxAttempts,
        progress: { current: 0, total: 1, message: "En cola" },
        nextRunAt: now,
        activeProjectSlot: "",
    });
    return { keyword, job, reused: false };
};

export const getRankingsForProject = async ({ userId, projectId }) => {
    const project = await getOwnedProject({ userId, projectId });
    return project;
};

export const rankingResponse = (keyword, snapshot = null) => ({
    id: keyword._id,
    phrase: keyword.phrase,
    active: keyword.active,
    lastCheckedAt: keyword.lastCheckedAt,
    latest: snapshot ? {
        position: snapshot.position,
        resultUrl: snapshot.resultUrl,
        resultTitle: snapshot.resultTitle,
        resultDomain: snapshot.resultDomain,
        topLeaders: snapshot.topLeaders || [],
        source: snapshot.source,
        capturedAt: snapshot.capturedAt,
        searchSettings: snapshot.searchSettings,
    } : null,
});


export const createRunKey = (keywordId) => crypto.createHash("sha256").update(`ranking:${keywordId}`).digest("hex");
