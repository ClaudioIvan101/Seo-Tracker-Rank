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
    try {
        const { keyword, project } = await createKeyword({ userId: getUserId(req), projectId: req.body?.projectId, phrase: req.body?.phrase });
        const { job } = await createRankingJob({ userId: getUserId(req), keywordId: keyword._id });
        dispatchNextJob();
        return sendApiSuccess(req, res, { keyword: rankingResponse(keyword), job: toJobResponse(job), projectId: project._id }, 202);
    } catch (error) { return sendError(req, res, error); }
};

export const listRankings = async (req, res) => {
    try {
        const project = await getRankingsForProject({ userId: getUserId(req), projectId: req.query.projectId });
        const keywords = await Keyword.find({ userId: getUserId(req), projectId: project._id, active: true }).sort({ phrase: 1 }).lean();
        const snapshots = await RankingSnapshot.find({ keywordId: { $in: keywords.map((keyword) => keyword._id) } }).sort({ capturedAt: -1 }).lean();
        const latest = new Map();
        for (const snapshot of snapshots) if (!latest.has(snapshot.keywordId.toString())) latest.set(snapshot.keywordId.toString(), snapshot);
        return sendApiSuccess(req, res, { project: { id: project._id, searchSettings: project.searchSettings }, rankings: keywords.map((keyword) => rankingResponse(keyword, latest.get(keyword._id.toString()))) });
    } catch (error) { return sendError(req, res, error); }
};

export const refreshRanking = async (req, res) => {
    try {
        const { keyword, job, reused } = await createRankingJob({ userId: getUserId(req), keywordId: req.params.keywordId });
        if (job.status === "queued") dispatchNextJob();
        return sendApiSuccess(req, res, { keyword: rankingResponse(keyword), job: toJobResponse(job), reused }, reused ? 200 : 202);
    } catch (error) { return sendError(req, res, error); }
};

export const removeKeyword = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.keywordId)) return sendApiError(req, res, { status: 404, code: "KEYWORD_NOT_FOUND", message: "Keyword no encontrada." });
    const keyword = await Keyword.findOneAndUpdate({ _id: req.params.keywordId, userId: getUserId(req) }, { $set: { active: false } }, { new: true });
    if (!keyword) return sendApiError(req, res, { status: 404, code: "KEYWORD_NOT_FOUND", message: "Keyword no encontrada." });
    return sendApiSuccess(req, res, { keyword: rankingResponse(keyword) });
};
