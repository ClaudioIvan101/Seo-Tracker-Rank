import PageAudit from "../../models/PageAudit.js";
import CrawlPage from "../../models/CrawlPage.js";
import SiteAuditRun from "../../models/SiteAuditRun.js";
import { evaluateAuditRules } from "../../services/auditRulesService.js";
import { getPageSpeedData } from "../../services/pageSpeedService.js";
import { scrapeUrl } from "../../services/scraperService.js";
import { refreshSiteAuditRun } from "../site-audits/siteAuditService.js";

export const runPageAuditJob = async ({ job, updateProgress }) => {
    if (job.siteAuditRunId) {
        const run = await SiteAuditRun.findById(job.siteAuditRunId).select("status");
        if (run?.status === "cancelled") return;
    }
    if (job.siteAuditRunId) {
        await CrawlPage.updateOne(
            { siteAuditRunId: job.siteAuditRunId, pageAuditJobId: job._id },
            { $set: { status: "auditing" } },
        );
    }
    await updateProgress(job, { stage: "fetching", current: 0, total: 1, message: "Auditando la página" });
    const scraped = await scrapeUrl(job.payload.url);
    if (!scraped.success) throw new Error(scraped.error || "Page audit scrape failed");

    await updateProgress(job, { stage: "evaluating", current: 0, total: 1, message: "Evaluando reglas SEO" });
    const snapshot = scraped.data;
    const scoring = evaluateAuditRules(snapshot);
    const performanceData = await getPageSpeedData({ url: snapshot.finalUrl || job.payload.url });
    const crawlPage = job.siteAuditRunId
        ? await CrawlPage.findOne({ siteAuditRunId: job.siteAuditRunId, pageAuditJobId: job._id })
        : null;

    const pageAudit = await PageAudit.findOneAndUpdate(
        { jobId: job._id },
        {
            $set: {
                userId: job.userId,
                projectId: job.projectId,
                siteAuditRunId: job.siteAuditRunId,
                crawlPageId: crawlPage?._id || null,
                url: job.payload.url,
                finalUrl: snapshot.finalUrl,
                httpStatus: snapshot.httpStatus,
                contentType: snapshot.contentType,
                source: "http_fetch",
                capturedAt: new Date(),
                overallScore: scoring.overallScore,
                categories: scoring.categories,
                issueSummary: scoring.issueSummary,
                metaData: snapshot.metaData,
                headings: snapshot.headings,
                links: snapshot.links,
                images: snapshot.images,
                loadTime: snapshot.loadTime,
                pageSize: snapshot.pageSize,
                wordCount: snapshot.wordCount,
                issues: scoring.issues,
                performanceData,
            },
        },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },

    );

    if (crawlPage) {
        const noindex = /\bnoindex\b/i.test(`${snapshot.metaData?.robots || ""} ${snapshot.metaData?.xRobotsTag || ""}`);
        await CrawlPage.updateOne(
            { _id: crawlPage._id },
            {
                $set: {
                    status: "completed",
                    canonicalUrl: snapshot.metaData?.canonicalUrl || "",
                    httpStatus: snapshot.httpStatus,
                    indexable: !noindex && snapshot.httpStatus >= 200 && snapshot.httpStatus < 300,
                    pageAuditId: pageAudit._id,
                    capturedAt: new Date(),
                },
            },
        );
        await refreshSiteAuditRun(job.siteAuditRunId);
    }

    await updateProgress(job, { stage: "completed", current: 1, total: 1, message: "Auditoría lista" });
};
