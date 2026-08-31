import crypto from "node:crypto";
import mongoose from "mongoose";
import { getJobLimits } from "../../config/planLimits.js";
import AiPrompt from "../../models/AiPrompt.js";
import AiProviderResult from "../../models/AiProviderResult.js";
import AiVisibilityProfile from "../../models/AiVisibilityProfile.js";
import AiVisibilityRun from "../../models/AiVisibilityRun.js";
import Job from "../../models/Job.js";
import Project from "../../models/Project.js";
import User from "../../models/User.js";
import { configuredProviders } from "../../services/aiProviders/providerContract.js";
import { createIdempotencyKey } from "../jobs/jobService.js";

export class AiVisibilityRequestError extends Error {
    constructor(statusCode, code, message, details = {}) {
        super(message);
        this.statusCode = statusCode;
        this.code = code;
        this.details = details;
    }
}

export const getOwnedProject = async ({ userId, projectId }) => {
    if (!mongoose.isValidObjectId(projectId)) throw new AiVisibilityRequestError(400, "INVALID_PROJECT", "Proyecto inválido.");
    const project = await Project.findOne({ _id: projectId, userId });
    if (!project) throw new AiVisibilityRequestError(404, "PROJECT_NOT_FOUND", "Proyecto no encontrado.");
    return project;
};

const normalizeProfile = (profile, project) => ({
    brandName: profile?.brandName || project.name,
    brandAliases: [...new Set([...(profile?.brandAliases || []), project.domain])],
    category: profile?.category || "",
    country: profile?.country || project.country,
    language: profile?.language || project.language,
    competitors: profile?.competitors?.length ? profile.competitors : (project.competitors || []).map((competitor) => ({ name: competitor.domain, aliases: [] })),
});

export const getOrCreateProfile = async ({ userId, projectId }) => {
    const project = await getOwnedProject({ userId, projectId });
    let profile = await AiVisibilityProfile.findOne({ projectId: project._id, userId });
    if (!profile) profile = await AiVisibilityProfile.create({ userId, projectId: project._id, ...normalizeProfile(null, project) });
    return { project, profile };
};

export const updateProfile = async ({ userId, projectId, input }) => {
    const { project, profile } = await getOrCreateProfile({ userId, projectId });
    const brandName = String(input.brandName || "").trim();
    const category = String(input.category || "").trim();
    if (!brandName || !category) throw new AiVisibilityRequestError(400, "AI_PROFILE_INCOMPLETE", "Indicá la marca y categoría antes de generar prompts.");
    const aliases = Array.isArray(input.brandAliases) ? input.brandAliases.map((value) => String(value).trim()).filter(Boolean).slice(0, 10) : profile.brandAliases;
    const competitors = Array.isArray(input.competitors) ? input.competitors.map((competitor) => ({ name: String(competitor?.name || "").trim(), aliases: Array.isArray(competitor?.aliases) ? competitor.aliases.map((value) => String(value).trim()).filter(Boolean).slice(0, 10) : [] })).filter((competitor) => competitor.name).slice(0, 10) : profile.competitors;
    profile.set({ brandName, category, brandAliases: aliases, competitors, country: String(input.country || profile.country || project.country).toUpperCase(), language: String(input.language || profile.language || project.language).toLowerCase() });
    await profile.save();
    return profile;
};

export const validatePromptInput = (input) => {
    const text = String(input.text || "").trim();
    if (!text || text.length > 1200) throw new AiVisibilityRequestError(400, "INVALID_PROMPT", "Ingresá un prompt de hasta 1200 caracteres.");
    return text;
};

export const assertCanActivatePrompt = async ({ userId, projectId, excludingPromptId = null }) => {
    const user = await User.findById(userId).select("plan");
    const limits = getJobLimits("ai_visibility_run");
    const maxPrompts = limits.maxPrompts[user?.plan] || limits.maxPrompts.free;
    const query = { userId, projectId, active: true };
    if (excludingPromptId) query._id = { $ne: excludingPromptId };
    const activeCount = await AiPrompt.countDocuments(query);
    if (activeCount >= maxPrompts) throw new AiVisibilityRequestError(403, "AI_PROMPT_LIMIT_REACHED", `Tu plan permite hasta ${maxPrompts} prompts activos.`, { limit: maxPrompts });
};

const executionUsageSince = async ({ projectId, since }) => {
    // Failed setup or provider calls must not consume a user's usable monthly
    // allowance. There cannot be concurrent active runs for a project.
    return AiProviderResult.countDocuments({ projectId, status: "completed", capturedAt: { $gte: since } });
};

export const createAiVisibilityRun = async ({ userId, projectId, providers: requestedProviders, now = new Date() }) => {
    const [{ project, profile }, user] = await Promise.all([getOrCreateProfile({ userId, projectId }), User.findById(userId).select("plan")]);
    if (!profile.category) throw new AiVisibilityRequestError(409, "AI_PROFILE_INCOMPLETE", "Completá la categoría del perfil GEO antes de ejecutar prompts.");
    const prompts = await AiPrompt.find({ projectId: project._id, userId, active: true }).sort({ createdAt: 1 });
    if (!prompts.length) throw new AiVisibilityRequestError(409, "NO_ACTIVE_PROMPTS", "Activá al menos un prompt antes de ejecutar la visibilidad IA.");
    const availableProviders = configuredProviders();
    const providers = [...new Set((requestedProviders || []).filter((provider) => availableProviders.includes(provider)))];
    if (!providers.length) throw new AiVisibilityRequestError(503, "AI_PROVIDERS_NOT_CONFIGURED", "No hay proveedores de IA configurados en el servidor.");
    const limits = getJobLimits("ai_visibility_run");
    const maxPrompts = limits.maxPrompts[user?.plan] || limits.maxPrompts.free;
    if (prompts.length > maxPrompts) throw new AiVisibilityRequestError(403, "AI_PROMPT_LIMIT_REACHED", `Tu plan permite hasta ${maxPrompts} prompts activos.`, { limit: maxPrompts });
    const plannedExecutions = prompts.length * providers.length;
    const maxExecutions = limits.maxProviderExecutionsPerMonth[user?.plan] || limits.maxProviderExecutionsPerMonth.free;
    const used = await executionUsageSince({ projectId: project._id, since: new Date(now.getTime() - 30 * 24 * 60 * 60_000) });
    if (used + plannedExecutions > maxExecutions) throw new AiVisibilityRequestError(403, "AI_BUDGET_EXCEEDED", `Tu plan permite ${maxExecutions} consultas de IA por mes; ya se usaron ${used} y esta ejecución necesita ${plannedExecutions}.`, { used, plannedExecutions, maxExecutions });
    const activeRun = await AiVisibilityRun.findOne({ projectId: project._id, activeProjectSlot: "active" }).select("_id");
    if (activeRun) throw new AiVisibilityRequestError(409, "AI_RUN_ACTIVE", "Ya hay una ejecución de visibilidad IA en curso.", { runId: activeRun._id });
    const idempotencyKey = createIdempotencyKey({ projectId: project._id, type: "ai_visibility_run", url: `${prompts.map((prompt) => prompt._id).join(",")}:${providers.join(",")}`, now, windowMs: limits.idempotencyWindowMs });
    const existing = await AiVisibilityRun.findOne({ projectId: project._id, idempotencyKey });
    if (existing) {
        const job = await Job.findOne({ "payload.aiVisibilityRunId": existing._id, type: "ai_visibility_run" });
        return { run: existing, job, reused: true };
    }
    let run;
    try {
        run = await AiVisibilityRun.create({ userId, projectId: project._id, promptIds: prompts.map((prompt) => prompt._id), providers, plannedExecutions, idempotencyKey });
        const job = await Job.create({
            type: "ai_visibility_run", userId, projectId: project._id, payload: { url: project.url, aiVisibilityRunId: run._id },
            idempotencyKey: crypto.createHash("sha256").update(`ai-run:${run._id}`).digest("hex"), maxAttempts: limits.maxAttempts,
            progress: { current: 0, total: plannedExecutions, message: "En cola" }, nextRunAt: now, activeProjectSlot: "",
        });
        return { run, job, reused: false };
    } catch (error) {
        if (run) await run.deleteOne().catch(() => undefined);
        if (error?.code === 11000) {
            const current = await AiVisibilityRun.findOne({ projectId: project._id, activeProjectSlot: "active" }).select("_id");
            throw new AiVisibilityRequestError(409, "AI_RUN_ACTIVE", "Ya hay una ejecución de visibilidad IA en curso.", { runId: current?._id });
        }
        throw error;
    }
};

export const refreshAiVisibilityRun = async (runId) => {
    const [queued, running, completed, failed] = await Promise.all([
        AiProviderResult.countDocuments({ runId, status: "queued" }), AiProviderResult.countDocuments({ runId, status: "running" }),
        AiProviderResult.countDocuments({ runId, status: "completed" }), AiProviderResult.countDocuments({ runId, status: "failed" }),
    ]);
    const run = await AiVisibilityRun.findById(runId);
    if (!run) return null;
    if (run.status === "cancelled") return run;
    run.completedExecutions = completed;
    run.failedExecutions = failed;
    if (completed + failed === run.plannedExecutions && queued + running === 0) {
        run.status = completed === 0 ? "failed" : failed ? "partial" : "completed";
        run.completedAt = new Date();
        run.activeProjectSlot = undefined;
        if (completed === 0 && !run.safeError) run.safeError = "No se pudo obtener una respuesta de los proveedores configurados.";
    }
    await run.save();
    return run;
};

export const cancelAiVisibilityRun = async ({ userId, runId }) => {
    if (!mongoose.isValidObjectId(runId)) throw new AiVisibilityRequestError(404, "AI_RUN_NOT_FOUND", "Ejecución de visibilidad IA no encontrada.");
    const run = await AiVisibilityRun.findOne({ _id: runId, userId });
    if (!run) throw new AiVisibilityRequestError(404, "AI_RUN_NOT_FOUND", "Ejecución de visibilidad IA no encontrada.");
    if (!["queued", "running"].includes(run.status)) throw new AiVisibilityRequestError(409, "AI_RUN_NOT_CANCELLABLE", "Esta ejecución ya terminó y no se puede cancelar.");

    const now = new Date();
    await Promise.all([
        Job.updateMany(
            { "payload.aiVisibilityRunId": run._id, status: { $in: ["queued", "running"] } },
            { $set: { status: "cancelled", stage: "cancelled", completedAt: now, safeError: "Ejecución cancelada por el usuario.", "progress.message": "Cancelada" }, $unset: { lockedAt: "", leaseExpiresAt: "", activeProjectSlot: "" } },
        ),
        AiProviderResult.updateMany(
            { runId: run._id, status: { $in: ["queued", "running"] } },
            { $set: { status: "cancelled", safeError: "Ejecución cancelada por el usuario." } },
        ),
    ]);
    run.status = "cancelled";
    run.safeError = "Ejecución cancelada por el usuario.";
    run.completedAt = now;
    run.activeProjectSlot = undefined;
    await run.save();
    return run;
};

// A process restart can leave provider results as queued/running even though
// their retry budget was exhausted. Reconcile that durable job state when the
// user opens the run, then let the normal lifecycle close the parent run.
export const reconcileAiVisibilityRun = async (runId) => {
    const run = await AiVisibilityRun.findById(runId);
    if (!run || !["queued", "running"].includes(run.status)) return run;
    const pendingResults = await AiProviderResult.find({ runId, status: { $in: ["queued", "running"] } }).select("_id jobId").lean();
    if (!pendingResults.length) return refreshAiVisibilityRun(runId);
    const jobIds = pendingResults.map((result) => result.jobId).filter(Boolean);
    if (jobIds.length) {
        const failedJobs = await Job.find({ _id: { $in: jobIds }, status: "failed" }).select("_id safeError").lean();
        const errorsByJobId = new Map(failedJobs.map((job) => [job._id.toString(), job.safeError || "La consulta agotó sus intentos."]));
        const staleResultIds = pendingResults.filter((result) => errorsByJobId.has(result.jobId?.toString())).map((result) => result._id);
        if (staleResultIds.length) {
            await AiProviderResult.updateMany(
                { _id: { $in: staleResultIds }, status: { $in: ["queued", "running"] } },
                { $set: { status: "failed", safeError: "No pudimos obtener una respuesta de este proveedor." } },
            );
            return refreshAiVisibilityRun(runId);
        }
    }
    return run;
};

export const markAiProviderResultFailed = async (job) => {
    const resultId = job.payload?.aiProviderResultId;
    if (!resultId) return;
    const result = await AiProviderResult.findByIdAndUpdate(resultId, { $set: { status: "failed", safeError: "No pudimos obtener una respuesta de este proveedor." } }, { returnDocument: 'after' });

    if (result) await refreshAiVisibilityRun(result.runId);
};

export const markAiVisibilityRunFailed = async (job) => {
    const runId = job.payload?.aiVisibilityRunId;
    if (!runId) return;
    await AiVisibilityRun.updateOne({ _id: runId }, { $set: { status: "failed", safeError: "No pudimos iniciar la ejecución de visibilidad IA.", completedAt: new Date() }, $unset: { activeProjectSlot: "" } });
};
