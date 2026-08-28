import Keyword from "../../models/Keyword.js";
import Project from "../../models/Project.js";
import RankingSnapshot from "../../models/RankingSnapshot.js";
import { getOrganicRanking, parseRankingResponse } from "../../services/dataForSeoService.js";
import { fetchLiveSearchRankings } from "../../services/liveSearchService.js";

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

    let ranking;
    let source = "dataforseo";

    try {
        console.log(`[RankingJob] Querying DataForSEO for keyword: "${keyword.phrase}", target domain: "${project.domain}"`);
        const response = await getOrganicRanking({ keyword: keyword.phrase, ...searchSettings });
        ranking = parseRankingResponse({ body: response, targetDomain: project.domain });
        console.log(`[RankingJob] DataForSEO success for "${project.domain}": position=${ranking.position}`);
    } catch (dfseoError) {
        console.warn(`[RankingJob] DataForSEO failed (${dfseoError.message}). Falling back to Live SERP Scraper...`);
        await updateProgress(job, { stage: "scraping_serp", current: 0, total: 1, message: "Obteniendo líderes orgánicos en vivo" });
        ranking = await fetchLiveSearchRankings({
            keyword: keyword.phrase,
            targetDomain: project.domain,
            location: project.country || "ar",
        });
        source = "google_direct";
    }

    const capturedAt = new Date();
    await RankingSnapshot.findOneAndUpdate(
        { jobId: job._id },
        { $set: { userId: job.userId, projectId: job.projectId, keywordId: keyword._id, jobId: job._id, ...ranking, searchSettings, source, capturedAt } },
        { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
    );
    keyword.lastCheckedAt = capturedAt;
    await keyword.save();
    console.log(`[RankingJob] Ranking snapshot saved successfully for keyword "${keyword.phrase}" via ${source}`);
    await updateProgress(job, { stage: "completed", current: 1, total: 1, message: "Ranking actualizado" });
};
