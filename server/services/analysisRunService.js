import Analysis from "../models/Analysis.js";
import { evaluateAuditRules } from "./auditRulesService.js";
import { transitionAnalysis } from "./analysisLifecycleService.js";
import { scrapeUrl } from "./scraperService.js";

const ANALYSIS_FAILURE_MESSAGE = "No pudimos completar el análisis. Intentá nuevamente.";

export const runInitialPageAnalysis = async ({ analysisId }) => {
    const analysis = await Analysis.findById(analysisId);
    if (!analysis || analysis.status !== "queued") return;

    try {
        transitionAnalysis(analysis, "running");
        await analysis.save();

        const scrapeResult = await scrapeUrl(analysis.url);
        if (!scrapeResult.success) {
            throw new Error(scrapeResult.error || "Scraping failed");
        }

        const snapshot = scrapeResult.data;
        analysis.finalUrl = snapshot.finalUrl;
        analysis.httpStatus = snapshot.httpStatus;
        analysis.contentType = snapshot.contentType;
        analysis.metaData = snapshot.metaData;
        analysis.headings = snapshot.headings;
        analysis.links = snapshot.links;
        analysis.images = snapshot.images;
        analysis.loadTime = snapshot.loadTime;
        analysis.pageSize = snapshot.pageSize;
        analysis.wordCount = snapshot.wordCount;
        analysis.pagesDiscovered = 1;
        analysis.pagesAudited = 1;
        const scoring = evaluateAuditRules(snapshot);
        analysis.overallScore = scoring.overallScore;
        analysis.categories = scoring.categories;
        analysis.issues = scoring.issues;
        analysis.issueSummary = scoring.issueSummary;
        analysis.scoringStatus = "completed";
        transitionAnalysis(analysis, "completed");
        await analysis.save();
    } catch (error) {
        console.error("Initial page analysis failed:", error.message);
        if (analysis.status === "queued" || analysis.status === "running") {
            transitionAnalysis(analysis, "failed");
        }
        analysis.error = ANALYSIS_FAILURE_MESSAGE;
        await analysis.save().catch((saveError) => console.error("Failed to save analysis error:", saveError.message));
    }
};
