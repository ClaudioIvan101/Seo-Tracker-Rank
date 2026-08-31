import crypto from "node:crypto";
import AiCitation from "../../models/AiCitation.js";
import AiMention from "../../models/AiMention.js";
import AiPrompt from "../../models/AiPrompt.js";
import AiProviderResult from "../../models/AiProviderResult.js";
import AiVisibilityProfile from "../../models/AiVisibilityProfile.js";
import AiVisibilityRun from "../../models/AiVisibilityRun.js";
import Job from "../../models/Job.js";
import { runAiProviderQuery } from "../../services/aiProviders/index.js";
import { encryptAiResult } from "../../services/encryptedResultService.js";
import { getJobLimits } from "../../config/planLimits.js";
import { extractAiMentions } from "./mentionExtractionService.js";
import { refreshAiVisibilityRun } from "./aiVisibilityService.js";

export const runAiVisibilityRunJob = async ({ job, updateProgress }) => {
    const run = await AiVisibilityRun.findOne({ _id: job.payload.aiVisibilityRunId, userId: job.userId, projectId: job.projectId });
    if (!run) throw new Error("AI visibility run not found");
    const prompts = await AiPrompt.find({ _id: { $in: run.promptIds }, userId: job.userId, projectId: job.projectId, active: true });
    if (prompts.length * run.providers.length !== run.plannedExecutions) throw new Error("Active prompt set changed before execution");
    run.status = "running";
    run.startedAt = run.startedAt || new Date();
    run.safeError = "";
    await run.save();
    let created = 0;
    for (const prompt of prompts) {
        for (const provider of run.providers) {
            const result = await AiProviderResult.findOneAndUpdate(
                { runId: run._id, promptId: prompt._id, provider },
                { $setOnInsert: { userId: job.userId, projectId: job.projectId, runId: run._id, promptId: prompt._id, provider, status: "queued" } },
                { upsert: true, returnDocument: 'after' },
            );
            const child = await Job.findOneAndUpdate(
                { projectId: job.projectId, type: "ai_provider_query", idempotencyKey: crypto.createHash("sha256").update(`ai-provider:${run._id}:${prompt._id}:${provider}`).digest("hex") },
                {
                    $setOnInsert: {
                        userId: job.userId, projectId: job.projectId, payload: { url: job.payload.url, aiVisibilityRunId: run._id, aiProviderResultId: result._id },
                        idempotencyKey: crypto.createHash("sha256").update(`ai-provider:${run._id}:${prompt._id}:${provider}`).digest("hex"), maxAttempts: getJobLimits("ai_provider_query").maxAttempts,
                        progress: { current: 0, total: 1, message: "En cola" }, nextRunAt: new Date(), activeProjectSlot: "",
                    },
                },
                { upsert: true, returnDocument: 'after' },
            );

            if (!result.jobId) await AiProviderResult.updateOne({ _id: result._id }, { $set: { jobId: child._id } });
            created += 1;
            await updateProgress(job, { stage: "creating_queries", current: created, total: run.plannedExecutions, message: "Preparando consultas por proveedor" });
        }
    }
};

export const runAiProviderJob = async ({ job, updateProgress }) => {
    const result = await AiProviderResult.findOne({ _id: job.payload.aiProviderResultId, userId: job.userId, projectId: job.projectId });
    if (!result) throw new Error("AI provider result not found");
    const [run, prompt, profile] = await Promise.all([
        AiVisibilityRun.findOne({ _id: result.runId, userId: job.userId, projectId: job.projectId }),
        AiPrompt.findOne({ _id: result.promptId, userId: job.userId, projectId: job.projectId }),
        AiVisibilityProfile.findOne({ projectId: job.projectId, userId: job.userId }),
    ]);
    if (!run || !prompt || !profile) throw new Error("AI visibility data is unavailable");
    if (run.status === "cancelled") return;
    await AiProviderResult.updateOne({ _id: result._id }, { $set: { status: "running", safeError: "" } });
    await updateProgress(job, { stage: "querying_provider", current: 0, total: 1, message: `Consultando ${result.provider}` });
    const response = await runAiProviderQuery({ provider: result.provider, prompt: prompt.text, country: profile.country, language: profile.language });
    const mentions = extractAiMentions({ text: response.text, profile });
    await Promise.all([AiCitation.deleteMany({ providerResultId: result._id }), AiMention.deleteMany({ providerResultId: result._id })]);
    if (response.citations.length) await AiCitation.insertMany(response.citations.map((citation) => ({ providerResultId: result._id, ...citation })), { ordered: false });
    if (mentions.length) await AiMention.insertMany(mentions.map((mention) => ({ providerResultId: result._id, ...mention })), { ordered: false });
    await AiProviderResult.updateOne(
        { _id: result._id },
        { $set: { status: "completed", model: response.model, providerRequestId: response.providerRequestId, responsePreview: "", encryptedResponse: encryptAiResult({ text: response.text, raw: response.raw }), usage: response.usage, capturedAt: new Date() } },
    );
    await refreshAiVisibilityRun(run._id);
    await updateProgress(job, { stage: "completed", current: 1, total: 1, message: "Respuesta y evidencia guardadas" });
};
