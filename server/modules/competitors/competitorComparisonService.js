import Project from "../../models/Project.js";
import AiVisibilityProfile from "../../models/AiVisibilityProfile.js";
import AiVisibilityRun from "../../models/AiVisibilityRun.js";
import AiProviderResult from "../../models/AiProviderResult.js";
import AiMention from "../../models/AiMention.js";
import AiCitation from "../../models/AiCitation.js";
import Keyword from "../../models/Keyword.js";
import RankingSnapshot from "../../models/RankingSnapshot.js";

export const getCompetitorComparison = async ({ userId, projectId }) => {
    const project = await Project.findOne({ _id: projectId, userId });
    if (!project) {
        const error = new Error("Proyecto no encontrado.");
        error.statusCode = 404;
        error.code = "PROJECT_NOT_FOUND";
        throw error;
    }

    const profile = await AiVisibilityProfile.findOne({ projectId, userId });
    const brandName = profile?.brandName || project.name || "Tu Marca";
    const competitors = (profile?.competitors || []).map((c) => ({
        name: c.name,
        aliases: c.aliases || [],
    }));

    // 1. Métricas de Rankings Google (Top 10)
    const keywords = await Keyword.find({ projectId, userId, active: true });
    let youKeywordsTop10 = 0;
    for (const kw of keywords) {
        const snapshot = await RankingSnapshot.findOne({ keywordId: kw._id }).sort({ capturedAt: -1 });
        if (snapshot?.position && snapshot.position <= 10) {
            youKeywordsTop10 += 1;
        }
    }


    // 2. Métricas de Visibilidad en IA y Menciones
    const latestRun = await AiVisibilityRun.findOne({
        projectId,
        userId,
        status: { $in: ["completed", "partial"] },
    }).sort({ createdAt: -1 });

    let youAiMentions = 0;
    let youCitations = 0;
    const competitorStats = competitors.map((comp) => ({
        name: comp.name,
        aiMentionsCount: 0,
        aiShareOfMentions: 0,
        citationsCount: 0,
        promptsWon: 0,
    }));

    const promptsBreakdown = [];

    if (latestRun) {
        const results = await AiProviderResult.find({ runId: latestRun._id, status: "completed" }).populate("promptId", "text");
        for (const res of results) {
            const [brandMentions, compMentions, citations] = await Promise.all([
                AiMention.find({ providerResultId: res._id, entityType: "brand" }),
                AiMention.find({ providerResultId: res._id, entityType: "competitor" }),
                AiCitation.find({ providerResultId: res._id }),
            ]);

            const hasBrand = brandMentions.length > 0;
            if (hasBrand) youAiMentions += 1;

            const mentionedCompetitors = [];
            for (const cm of compMentions) {
                mentionedCompetitors.push(cm.entityName);
                const stat = competitorStats.find((s) => s.name.toLowerCase() === cm.entityName.toLowerCase());
                if (stat) {
                    stat.aiMentionsCount += 1;
                    stat.promptsWon += 1;
                }
            }

            // Citations check
            for (const cit of citations) {
                if (project.domain && cit.domain?.includes(project.domain.replace(/^www\./, "").toLowerCase())) {
                    youCitations += 1;
                }
                for (const comp of competitorStats) {
                    if (cit.domain?.includes(comp.name.replace(/^www\./, "").toLowerCase())) {
                        comp.citationsCount += 1;
                    }
                }
            }

            promptsBreakdown.push({
                prompt: res.promptId?.text || "Consulta IA",
                provider: res.provider,
                youMentioned: hasBrand,
                competitorsMentioned: mentionedCompetitors,
            });
        }
    }

    const totalMentions = youAiMentions + competitorStats.reduce((sum, c) => sum + c.aiMentionsCount, 0);
    const youShareOfMentions = totalMentions > 0 ? Math.round((youAiMentions / totalMentions) * 100) : 0;

    for (const comp of competitorStats) {
        comp.aiShareOfMentions = totalMentions > 0 ? Math.round((comp.aiMentionsCount / totalMentions) * 100) : 0;
    }

    return {
        brandName,
        domain: project.domain,
        competitors: competitorStats,
        you: {
            brandName,
            aiShareOfMentions: youShareOfMentions,
            aiMentionsCount: youAiMentions,
            keywordsTop10: youKeywordsTop10,
            citationsCount: youCitations,
            promptsWon: youAiMentions,
        },
        promptsBreakdown: promptsBreakdown.slice(0, 15),
    };
};
