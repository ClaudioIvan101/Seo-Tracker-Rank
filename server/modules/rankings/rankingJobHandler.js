import Keyword from "../../models/Keyword.js";
import Project from "../../models/Project.js";
import RankingSnapshot from "../../models/RankingSnapshot.js";
import { getOrganicRanking, parseRankingResponse } from "../../services/dataForSeoService.js";

export const runRankingJob = async ({ job, updateProgress }) => {
    const [keyword, project] = await Promise.all([
        Keyword.findOne({ _id: job.payload.keywordId, userId: job.userId, projectId: job.projectId, active: true }),
        Project.findOne({ _id: job.projectId, userId: job.userId }),
    ]);
    if (!keyword || !project) throw new Error("Keyword or project no longer exists");
    await updateProgress(job, { stage: "checking_serp", current: 0, total: 1, message: "Consultando resultados orgánicos" });
    const settings = project.searchSettings || {};
    const searchSettings = {
        locationName: settings.locationName || "Argentina",
        languageCode: settings.languageCode || project.language || "es",
        device: settings.device || "desktop",
        depth: 20,
    };
    const response = await getOrganicRanking({ keyword: keyword.phrase, ...searchSettings });
    const ranking = parseRankingResponse({ body: response, targetDomain: project.domain });
    const capturedAt = new Date();
    await RankingSnapshot.findOneAndUpdate(
        { jobId: job._id },
        { $set: { userId: job.userId, projectId: job.projectId, keywordId: keyword._id, jobId: job._id, ...ranking, searchSettings, source: "dataforseo", capturedAt } },
        { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    keyword.lastCheckedAt = capturedAt;
    await keyword.save();
    await updateProgress(job, { stage: "completed", current: 1, total: 1, message: "Ranking actualizado" });
};
