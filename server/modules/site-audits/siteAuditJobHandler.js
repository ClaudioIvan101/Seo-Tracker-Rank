import crypto from "node:crypto";
import CrawlPage from "../../models/CrawlPage.js";
import Job from "../../models/Job.js";
import SiteAuditRun from "../../models/SiteAuditRun.js";
import User from "../../models/User.js";
import { getJobLimits } from "../../config/planLimits.js";
import { discoverSitePages } from "./siteDiscoveryService.js";
import { getSiteAuditPageLimit } from "./siteAuditService.js";

export const runSiteDiscoveryJob = async ({ job, updateProgress }) => {
    const run = await SiteAuditRun.findOne({ _id: job.siteAuditRunId, userId: job.userId, projectId: job.projectId });
    if (!run) throw new Error("Site audit run not found");
    if (run.status === "cancelled") return;

    run.status = "discovering";
    run.startedAt = run.startedAt || new Date();
    await run.save();
    await updateProgress(job, { stage: "discovering", current: 0, total: 1, message: "Descubriendo páginas del sitio" });

    const user = await User.findById(job.userId).select("plan");
    const pageLimit = getSiteAuditPageLimit(user?.plan);
    const discovery = await discoverSitePages({ rootUrl: run.rootUrl, maxPages: pageLimit });
    const excluded = discovery.excluded.map((page) => ({
        updateOne: {
            filter: { siteAuditRunId: run._id, url: page.url },
            update: { $set: { userId: job.userId, projectId: job.projectId, url: page.url, source: page.source, status: "excluded", exclusionReason: page.exclusionReason } },
            upsert: true,
        },
    }));
    const selected = discovery.selected.map((page) => ({
        updateOne: {
            filter: { siteAuditRunId: run._id, url: page.url },
            update: { $set: { userId: job.userId, projectId: job.projectId, url: page.url, source: page.source, status: "queued", exclusionReason: "" } },
            upsert: true,
        },
    }));
    if (excluded.length + selected.length) await CrawlPage.bulkWrite([...excluded, ...selected]);
    const crawlPages = await CrawlPage.find({ siteAuditRunId: run._id, status: "queued" }).sort({ createdAt: 1 });
    const childJobs = await Promise.all(crawlPages.map(async (page) => {
        const idempotencyKey = crypto.createHash("sha256").update(`site-page:${run._id}:${page.url}`).digest("hex");
        const child = await Job.findOneAndUpdate(
            { projectId: job.projectId, type: "page_audit", idempotencyKey },
            {
                $setOnInsert: {
                    userId: job.userId,
                    projectId: job.projectId,
                    siteAuditRunId: run._id,
                    payload: { url: page.url },
                    idempotencyKey,
                    maxAttempts: getJobLimits("page_audit").maxAttempts,
                    stage: "queued",
                    progress: { current: 0, total: 1, message: "En cola" },
                    nextRunAt: new Date(),
                    activeProjectSlot: "",
                },
            },
            { upsert: true, returnDocument: 'after' },

        );
        await CrawlPage.updateOne({ _id: page._id }, { $set: { pageAuditJobId: child._id } });
        return child;
    }));
    const currentRun = await SiteAuditRun.findById(run._id).select("status");
    if (currentRun?.status === "cancelled") return;
    run.status = childJobs.length ? "running" : "completed";
    run.pagesDiscovered = discovery.discovered;
    run.pagesSelected = childJobs.length;
    run.pagesExcluded = discovery.excluded.length;
    if (!childJobs.length) {
        run.completedAt = new Date();
        run.capturedAt = run.completedAt;
        run.activeProjectSlot = undefined;
    }
    await run.save();
    await updateProgress(job, { stage: "discovered", current: childJobs.length, total: childJobs.length, message: `${childJobs.length} páginas en cola` });
};
