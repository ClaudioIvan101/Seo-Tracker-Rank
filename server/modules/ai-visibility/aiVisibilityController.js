import mongoose from "mongoose";
import AiCitation from "../../models/AiCitation.js";
import AiMention from "../../models/AiMention.js";
import AiPrompt from "../../models/AiPrompt.js";
import AiProviderResult from "../../models/AiProviderResult.js";
import AiVisibilityRun from "../../models/AiVisibilityRun.js";
import { configuredProviders } from "../../services/aiProviders/providerContract.js";
import { decryptAiResult } from "../../services/encryptedResultService.js";
import { sendApiError, sendApiSuccess } from "../../utils/apiResponse.js";
import { dispatchNextJob } from "../jobs/jobRunner.js";
import { toJobResponse } from "../jobs/jobService.js";
import { buildPromptTemplates } from "./promptTemplateService.js";
import { assertCanActivatePrompt, cancelAiVisibilityRun, createAiVisibilityRun, getOrCreateProfile, getOwnedProject, AiVisibilityRequestError, reconcileAiVisibilityRun, updateProfile, validatePromptInput } from "./aiVisibilityService.js";

const getUserId = (req) => req.user?.id || req.user?._id || req.user;
const errorResponse = (req, res, error) => sendApiError(req, res, { status: error.statusCode || 500, code: error.code || "AI_VISIBILITY_FAILED", message: error.statusCode ? error.message : "No pudimos procesar la visibilidad IA.", details: error.details });
const runResponse = (run) => ({ id: run._id, status: run.status, plannedExecutions: run.plannedExecutions, completedExecutions: run.completedExecutions, failedExecutions: run.failedExecutions, providers: run.providers, error: run.safeError || null, createdAt: run.createdAt, completedAt: run.completedAt });

export const getProfile = async (req, res) => {
    try {
        const { profile } = await getOrCreateProfile({ userId: getUserId(req), projectId: req.query.projectId });
        return sendApiSuccess(req, res, { profile, configuredProviders: configuredProviders() });
    } catch (error) { return errorResponse(req, res, error); }
};

export const saveProfile = async (req, res) => {
    try {
        const profile = await updateProfile({ userId: getUserId(req), projectId: req.body?.projectId, input: req.body || {} });
        return sendApiSuccess(req, res, { profile });
    } catch (error) { return errorResponse(req, res, error); }
};

export const generatePrompts = async (req, res) => {
    try {
        const { profile } = await getOrCreateProfile({ userId: getUserId(req), projectId: req.body?.projectId });
        if (!profile.category) throw new AiVisibilityRequestError(409, "AI_PROFILE_INCOMPLETE", "Completá la categoría del perfil GEO antes de generar prompts.");
        const templates = buildPromptTemplates(profile);
        const operations = templates.map((template) => ({ updateOne: { filter: { projectId: profile.projectId, text: template.text }, update: { $setOnInsert: { userId: profile.userId, projectId: profile.projectId, ...template, active: false } }, upsert: true } }));
        if (operations.length) await AiPrompt.bulkWrite(operations, { ordered: false });
        const prompts = await AiPrompt.find({ projectId: profile.projectId, userId: profile.userId }).sort({ createdAt: 1 });
        return sendApiSuccess(req, res, { prompts, generated: templates.length });
    } catch (error) { return errorResponse(req, res, error); }
};

export const listPrompts = async (req, res) => {
    try {
        const project = await getOwnedProject({ userId: getUserId(req), projectId: req.query.projectId });
        const prompts = await AiPrompt.find({ projectId: project._id, userId: getUserId(req) }).sort({ createdAt: 1 });
        return sendApiSuccess(req, res, { prompts });
    } catch (error) { return errorResponse(req, res, error); }
};

export const createPrompt = async (req, res) => {
    try {
        const { profile } = await getOrCreateProfile({ userId: getUserId(req), projectId: req.body?.projectId });
        const active = Boolean(req.body?.active);
        if (active) await assertCanActivatePrompt({ userId: getUserId(req), projectId: profile.projectId });
        const prompt = await AiPrompt.create({ userId: getUserId(req), projectId: profile.projectId, text: validatePromptInput(req.body || {}), country: profile.country, language: profile.language, active, source: "manual" });
        return sendApiSuccess(req, res, { prompt }, 201);
    } catch (error) {
        if (error?.code === 11000) return sendApiError(req, res, { status: 409, code: "PROMPT_EXISTS", message: "Ese prompt ya existe para el proyecto." });
        return errorResponse(req, res, error);
    }
};

export const updatePrompt = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.promptId)) return sendApiError(req, res, { status: 404, code: "PROMPT_NOT_FOUND", message: "Prompt no encontrado." });
    try {
        const update = {};
        if (typeof req.body?.text !== "undefined") update.text = validatePromptInput(req.body);
        if (typeof req.body?.active !== "undefined") {
            update.active = Boolean(req.body.active);
            if (update.active) {
                const current = await AiPrompt.findOne({ _id: req.params.promptId, userId: getUserId(req) }).select("projectId active");
                if (!current) return sendApiError(req, res, { status: 404, code: "PROMPT_NOT_FOUND", message: "Prompt no encontrado." });
                if (!current.active) await assertCanActivatePrompt({ userId: getUserId(req), projectId: current.projectId, excludingPromptId: current._id });
            }
        }
        const prompt = await AiPrompt.findOneAndUpdate({ _id: req.params.promptId, userId: getUserId(req) }, { $set: update }, { returnDocument: 'after' });

        if (!prompt) return sendApiError(req, res, { status: 404, code: "PROMPT_NOT_FOUND", message: "Prompt no encontrado." });
        return sendApiSuccess(req, res, { prompt });
    } catch (error) { return errorResponse(req, res, error); }
};

export const deletePrompt = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.promptId)) return sendApiError(req, res, { status: 404, code: "PROMPT_NOT_FOUND", message: "Prompt no encontrado." });
    const prompt = await AiPrompt.findOneAndDelete({ _id: req.params.promptId, userId: getUserId(req) });
    if (!prompt) return sendApiError(req, res, { status: 404, code: "PROMPT_NOT_FOUND", message: "Prompt no encontrado." });
    return sendApiSuccess(req, res, { deleted: true });
};

export const createRun = async (req, res) => {
    try {
        const { run, job, reused } = await createAiVisibilityRun({ userId: getUserId(req), projectId: req.body?.projectId, providers: req.body?.providers });
        if (job?.status === "queued") dispatchNextJob();
        return sendApiSuccess(req, res, { run: runResponse(run), job: job ? toJobResponse(job) : null, reused }, reused ? 200 : 202);
    } catch (error) { return errorResponse(req, res, error); }
};

export const cancelRun = async (req, res) => {
    try {
        const run = await cancelAiVisibilityRun({ userId: getUserId(req), runId: req.params.runId });
        return sendApiSuccess(req, res, { run: runResponse(run) });
    } catch (error) { return errorResponse(req, res, error); }
};

export const listRuns = async (req, res) => {
    try {
        const project = await getOwnedProject({ userId: getUserId(req), projectId: req.query.projectId });
        const runs = await AiVisibilityRun.find({ projectId: project._id, userId: getUserId(req) }).sort({ createdAt: -1 }).limit(20);
        return sendApiSuccess(req, res, { runs: runs.map(runResponse) });
    } catch (error) { return errorResponse(req, res, error); }
};

export const getRun = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.runId)) return sendApiError(req, res, { status: 404, code: "AI_RUN_NOT_FOUND", message: "Ejecución no encontrada." });
    let run = await AiVisibilityRun.findOne({ _id: req.params.runId, userId: getUserId(req) });
    if (!run) return sendApiError(req, res, { status: 404, code: "AI_RUN_NOT_FOUND", message: "Ejecución no encontrada." });
    run = await reconcileAiVisibilityRun(run._id);
    const results = await AiProviderResult.find({ runId: run._id, userId: getUserId(req) }).select("+encryptedResponse").populate("promptId", "text").sort({ createdAt: 1 }).lean();
    const resultIds = results.map((result) => result._id);
    const [citations, mentions] = await Promise.all([AiCitation.find({ providerResultId: { $in: resultIds } }).lean(), AiMention.find({ providerResultId: { $in: resultIds } }).lean()]);
    const byResult = (items) => items.reduce((map, item) => { const key = item.providerResultId.toString(); map.set(key, [...(map.get(key) || []), item]); return map; }, new Map());
    const citationsByResult = byResult(citations);
    const mentionsByResult = byResult(mentions);
    return sendApiSuccess(req, res, { run: runResponse(run), results: results.map((result) => {
        let responsePreview = "";
        try { responsePreview = result.encryptedResponse ? JSON.parse(decryptAiResult(result.encryptedResponse)).text?.slice(0, 1200) || "" : ""; } catch { responsePreview = ""; }
        return { id: result._id, provider: result.provider, status: result.status, model: result.model, prompt: result.promptId?.text || "", responsePreview, usage: result.usage, capturedAt: result.capturedAt, error: result.safeError || null, citations: citationsByResult.get(result._id.toString()) || [], mentions: mentionsByResult.get(result._id.toString()) || [] };
    }) });
};

export const getProviderResult = async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.resultId)) return sendApiError(req, res, { status: 404, code: "AI_RESULT_NOT_FOUND", message: "Resultado no encontrado." });
    try {
        const result = await AiProviderResult.findOne({ _id: req.params.resultId, userId: getUserId(req) }).select("+encryptedResponse");
        if (!result) return sendApiError(req, res, { status: 404, code: "AI_RESULT_NOT_FOUND", message: "Resultado no encontrado." });
        const raw = result.encryptedResponse ? JSON.parse(decryptAiResult(result.encryptedResponse)) : null;
        return sendApiSuccess(req, res, { result: { id: result._id, provider: result.provider, model: result.model, status: result.status, response: raw?.text || "", citations: await AiCitation.find({ providerResultId: result._id }), mentions: await AiMention.find({ providerResultId: result._id }) } });
    } catch (error) { return errorResponse(req, res, error); }
};
