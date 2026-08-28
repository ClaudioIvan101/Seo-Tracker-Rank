import Keyword from "../../models/Keyword.js";
import Project from "../../models/Project.js";
import RankingSnapshot from "../../models/RankingSnapshot.js";
import { getOrganicRanking, parseRankingResponse } from "../../services/dataForSeoService.js";

export const runRankingJob = async ({ job, updateProgress }) => {
    console.log(`[RankingJob] Starting rank check job ${job._id} for keywordId: ${job.payload?.keywordId}`);
    const [keyword, project] = await Promise.all([
        Keyword.findOne({ _id: job.payload.keywordId, userId: job.userId, projectId: job.projectId, active: true }),
        Project.findOne({ _id: job.projectId, userId: job.userId }),
    ]);
    if (!keyword || !project) {
        console.error(`[RankingJob] Aborted: Keyword (${job.payload?.keywordId}) or project (${job.projectId}) not found`);
        throw new Error("Keyword or project no longer exists");
    }

    await updateProgress(job, { stage: "checking_serp", current: 0, total: 1, message: "Consultando resultados orgánicos" });
    const settings = project.searchSettings || {};
    const searchSettings = {
        locationName: settings.locationName || project.country || "Argentina",
        languageCode: settings.languageCode || project.language || "es",
        device: settings.device || "desktop",
        depth: 20,
    };

    console.log(`[RankingJob] Querying DataForSEO for keyword: "${keyword.phrase}", target domain: "${project.domain}", settings:`, searchSettings);
    const response = await getOrganicRanking({ keyword: keyword.phrase, ...searchSettings });
    console.log(`[RankingJob] DataForSEO API response status_code: ${response?.tasks?.[0]?.status_code}, cost: ${response?.tasks?.[0]?.cost}`);
    
    const ranking = parseRankingResponse({ body: response, targetDomain: project.domain });
    console.log(`[RankingJob] Parsed ranking for "${project.domain}": position=${ranking.position}, url=${ranking.resultUrl}`);

    const capturedAt = new Date();
    await RankingSnapshot.findOneAndUpdate(
        { jobId: job._id },
        { $set: { userId: job.userId, projectId: job.projectId, keywordId: keyword._id, jobId: job._id, ...ranking, searchSettings, source: "dataforseo", capturedAt } },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },

    );
    keyword.lastCheckedAt = capturedAt;
    await keyword.save();
    console.log(`[RankingJob] Ranking snapshot saved successfully for keyword "${keyword.phrase}"`);
    await updateProgress(job, { stage: "completed", current: 1, total: 1, message: "Ranking actualizado" });
};

