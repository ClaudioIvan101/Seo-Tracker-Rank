import mongoose from "mongoose";
import Keyword from "../../models/Keyword.js";
import RankingSnapshot from "../../models/RankingSnapshot.js";
import { sendApiError, sendApiSuccess } from "../../utils/apiResponse.js";
import { dispatchNextJob } from "../jobs/jobRunner.js";
import { toJobResponse } from "../jobs/jobService.js";
import { createKeyword, createRankingJob, getRankingsForProject, RankingRequestError, rankingResponse } from "./rankingService.js";

const getUserId = (req) => req.user?.id || req.user?._id || req.user;
const sendError = (req, res, error) => sendApiError(req, res, { status: error.statusCode || 500, code: error.code || "RANKING_FAILED", message: error.statusCode ? error.message : "No pudimos procesar los rankings.", details: error.details });

export const addKeyword = async (req, res) => {
    const userId = getUserId(req);
    const { projectId, phrase } = req.body || {};
    console.log(`[RankingController] addKeyword called - userId: ${userId}, projectId: ${projectId}, phrase: "${phrase}"`);
    try {
        const { keyword, project } = await createKeyword({ userId, projectId, phrase });
        console.log(`[RankingController] Keyword created in DB: id=${keyword._id}, phrase="${keyword.phrase}". Creating ranking job...`);
        const { job } = await createRankingJob({ userId, keywordId: keyword._id });
        console.log(`[RankingController] Ranking job created: id=${job._id}, status=${job.status}. Dispatching runner...`);
        dispatchNextJob();
        return sendApiSuccess(req, res, { keyword: rankingResponse(keyword), job: toJobResponse(job), projectId: project._id }, 202);
    } catch (error) {
        console.error(`[RankingController] addKeyword error:`, error.message, error.stack);
        return sendError(req, res, error);
    }
};

export const listRankings = async (req, res) => {
    const userId = getUserId(req);
    const { projectId } = req.query;
    console.log(`[RankingController] listRankings called - userId: ${userId}, projectId: ${projectId}`);
    try {
        const project = await getRankingsForProject({ userId, projectId });
        const keywords = await Keyword.find({ userId, projectId: project._id, active: true }).sort({ phrase: 1 }).lean();
        const snapshots = await RankingSnapshot.find({ keywordId: { $in: keywords.map((keyword) => keyword._id) } }).sort({ capturedAt: -1 }).lean();
        const latest = new Map();
        for (const snapshot of snapshots) if (!latest.has(snapshot.keywordId.toString())) latest.set(snapshot.keywordId.toString(), snapshot);
        console.log(`[RankingController] Returning ${keywords.length} keywords for project ${project.domain}`);
        return sendApiSuccess(req, res, { project: { id: project._id, searchSettings: project.searchSettings }, rankings: keywords.map((keyword) => rankingResponse(keyword, latest.get(keyword._id.toString()))) });
    } catch (error) {
        console.error(`[RankingController] listRankings error:`, error.message);
        return sendError(req, res, error);
    }
};

export const refreshRanking = async (req, res) => {
    const userId = getUserId(req);
    const { keywordId } = req.params;
    console.log(`[RankingController] refreshRanking called - keywordId: ${keywordId}`);
    try {
        const { keyword, job, reused } = await createRankingJob({ userId, keywordId });
        if (job.status === "queued") dispatchNextJob();
        return sendApiSuccess(req, res, { keyword: rankingResponse(keyword), job: toJobResponse(job), reused }, reused ? 200 : 202);
    } catch (error) {
        console.error(`[RankingController] refreshRanking error:`, error.message);
        return sendError(req, res, error);
    }
};

export const removeKeyword = async (req, res) => {
    const userId = getUserId(req);
    const { keywordId } = req.params;
    console.log(`[RankingController] removeKeyword called - keywordId: ${keywordId}`);
    if (!mongoose.isValidObjectId(keywordId)) return sendApiError(req, res, { status: 404, code: "KEYWORD_NOT_FOUND", message: "Keyword no encontrada." });
    const keyword = await Keyword.findOneAndUpdate({ _id: keywordId, userId }, { $set: { active: false } }, { returnDocument: 'after' });

    if (!keyword) return sendApiError(req, res, { status: 404, code: "KEYWORD_NOT_FOUND", message: "Keyword no encontrada." });
    return sendApiSuccess(req, res, { keyword: rankingResponse(keyword) });
};

