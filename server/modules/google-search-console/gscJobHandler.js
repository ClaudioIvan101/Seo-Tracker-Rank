import GoogleConnection from "../../models/GoogleConnection.js";
import GscMetric from "../../models/GscMetric.js";
import GscSyncRun from "../../models/GscSyncRun.js";
import SearchConsoleProperty from "../../models/SearchConsoleProperty.js";
import { getGoogleAccessToken, querySearchAnalytics } from "../../services/googleSearchConsoleService.js";
import { toGscMetricDocuments } from "../../services/gscMetricService.js";

const queries = [
    { kind: "daily", dimensions: ["date"], rowLimit: 100 },
    { kind: "query", dimensions: ["query"], rowLimit: 1000 },
    { kind: "page", dimensions: ["page"], rowLimit: 1000 },
    { kind: "query_page", dimensions: ["query", "page"], rowLimit: 1000 },
    { kind: "query_context", dimensions: ["query", "country", "device"], rowLimit: 1000 },
];

export const runGscSyncJob = async ({ job, updateProgress }) => {
    const run = await GscSyncRun.findOne({ _id: job.payload.gscSyncRunId, userId: job.userId, projectId: job.projectId });
    if (!run) throw new Error("Search Console sync run not found");
    const [property, connection] = await Promise.all([
        SearchConsoleProperty.findOne({ _id: run.propertyId, userId: job.userId, projectId: job.projectId }),
        GoogleConnection.findOne({ userId: job.userId, status: "connected" }).select("+refreshToken"),
    ]);
    if (!property || !connection) throw new Error("Search Console connection is not available");
    run.status = "running";
    run.safeError = "";
    await run.save();
    // A retry must replace partial rows from an interrupted attempt instead of
    // silently duplicating a reporting window.
    await GscMetric.deleteMany({ syncRunId: run._id });
    const accessToken = await getGoogleAccessToken(connection);
    const documents = [];
    for (let index = 0; index < queries.length; index += 1) {
        const query = queries[index];
        await updateProgress(job, { stage: `gsc_${query.kind}`, current: index, total: queries.length, message: "Importando datos de Search Console" });
        const rows = await querySearchAnalytics({ accessToken, siteUrl: property.siteUrl, startDate: run.startDate, endDate: run.endDate, dimensions: query.dimensions, rowLimit: query.rowLimit });
        documents.push(...toGscMetricDocuments({ rows, kind: query.kind, base: { userId: job.userId, projectId: job.projectId, syncRunId: run._id } }));
    }
    if (documents.length) await GscMetric.insertMany(documents, { ordered: false });
    run.status = "completed";
    run.capturedAt = new Date();
    await run.save();
    await updateProgress(job, { stage: "completed", current: queries.length, total: queries.length, message: "Search Console sincronizado" });
};
