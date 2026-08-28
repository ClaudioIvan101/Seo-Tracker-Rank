import mongoose from "mongoose";
import Project from "../../models/Project.js";
import SiteAuditRun from "../../models/SiteAuditRun.js";
import PageAudit from "../../models/PageAudit.js";
import CrawlPage from "../../models/CrawlPage.js";
import Keyword from "../../models/Keyword.js";
import RankingSnapshot from "../../models/RankingSnapshot.js";
import AiVisibilityProfile from "../../models/AiVisibilityProfile.js";
import AiVisibilityRun from "../../models/AiVisibilityRun.js";
import AiProviderResult from "../../models/AiProviderResult.js";
import AiMention from "../../models/AiMention.js";
import Opportunity from "../../models/Opportunity.js";
import { sendApiError, sendApiSuccess } from "../../utils/apiResponse.js";
import { evaluateOpportunitiesForProject } from "../opportunities/opportunityEvaluationService.js";

const getUserId = (req) => req.user?.id || req.user?._id || req.user;

export const getProjectOverview = async (req, res) => {
    try {
        const userId = getUserId(req);
        const { projectId } = req.query;

        if (!projectId || !mongoose.isValidObjectId(projectId)) {
            return sendApiError(req, res, {
                status: 400,
                code: "INVALID_PROJECT",
                message: "Proyecto inválido.",
            });
        }

        const project = await Project.findOne({ _id: projectId, userId });
        if (!project) {
            return sendApiError(req, res, {
                status: 404,
                code: "PROJECT_NOT_FOUND",
                message: "Proyecto no encontrado.",
            });
        }

        // 1. Salud Técnica SEO
        const latestSiteAudit = await SiteAuditRun.findOne({ projectId, userId }).sort({ createdAt: -1 });
        let healthScore = null;
        let technicalIssuesCount = 0;
        let auditedPagesCount = 0;

        if (latestSiteAudit) {
            auditedPagesCount = latestSiteAudit.pagesAudited || 0;
            const pageAudits = await PageAudit.find({ siteAuditRunId: latestSiteAudit._id, userId }).select("overallScore issues");
            if (pageAudits.length > 0) {
                const totalScore = pageAudits.reduce((acc, p) => acc + (p.overallScore || 0), 0);
                healthScore = Math.round(totalScore / pageAudits.length);
                technicalIssuesCount = pageAudits.reduce((acc, p) => acc + (p.issues?.length || 0), 0);
            }
        }

        // 2. Resumen de Rankings Orgánicos
        const keywords = await Keyword.find({ projectId, userId, active: true });
        let keywordsTop10Count = 0;
        let trackedKeywordsCount = keywords.length;
        const recentRankings = [];

        for (const kw of keywords) {
            const snapshot = await RankingSnapshot.findOne({ keywordId: kw._id }).sort({ capturedAt: -1 });
            const pos = snapshot?.position || null;
            if (pos && pos <= 10) {
                keywordsTop10Count += 1;
            }
            if (snapshot) {
                recentRankings.push({
                    phrase: kw.phrase,
                    position: pos,
                    capturedAt: snapshot.capturedAt,
                    topLeaders: snapshot.topLeaders || [],
                });
            }
        }

        // 3. Resumen de Visibilidad GEO / IA
        const profile = await AiVisibilityProfile.findOne({ projectId, userId });
        const latestAiRun = await AiVisibilityRun.findOne({
            projectId,
            userId,
            status: { $in: ["completed", "partial"] },
        }).sort({ createdAt: -1 });

        let youAiMentions = 0;
        let competitorAiMentions = 0;
        let shareOfMentions = 0;

        if (latestAiRun) {
            const results = await AiProviderResult.find({ runId: latestAiRun._id, status: "completed" });
            for (const r of results) {
                const [brandMentions, compMentions] = await Promise.all([
                    AiMention.find({ providerResultId: r._id, entityType: "brand" }),
                    AiMention.find({ providerResultId: r._id, entityType: "competitor" }),
                ]);
                if (brandMentions.length > 0) youAiMentions += 1;
                competitorAiMentions += compMentions.length;
            }
            const totalMentions = youAiMentions + competitorAiMentions;
            shareOfMentions = totalMentions > 0 ? Math.round((youAiMentions / totalMentions) * 100) : 0;
        }

        // 4. Resumen de Oportunidades & Top 3
        let opportunities = await Opportunity.find({ projectId, userId, status: "open" }).sort({ score: -1 });
        if (opportunities.length === 0) {
            try {
                opportunities = await evaluateOpportunitiesForProject({ userId, projectId });
            } catch (evalErr) {
                console.error("[Overview] Opportunity evaluation fallback error:", evalErr.message);
            }
        }

        const criticalCount = opportunities.filter((o) => o.priority === "critical").length;
        const highCount = opportunities.filter((o) => o.priority === "high").length;
        const topOpportunities = opportunities.slice(0, 3).map((o) => ({
            id: o._id,
            type: o.type,
            category: o.category,
            title: o.title,
            description: o.description,
            priority: o.priority,
            score: o.score,
            hasSolution: Boolean(o.aiSolution?.suggestedTitle || o.aiSolution?.contentBrief),
        }));

        // 5. Checklist de Onboarding
        const onboarding = {
            hasProject: true,
            hasSiteAudit: Boolean(latestSiteAudit && latestSiteAudit.status === "completed"),
            hasKeywords: trackedKeywordsCount >= 3,
            hasGeoProfile: Boolean(profile?.brandName && profile?.category),
            hasReviewedOpportunity: opportunities.some((o) => o.aiSolution?.suggestedTitle || o.status === "in_progress" || o.status === "completed"),
            completedSteps: 1,
            totalSteps: 5,
            percentage: 20,
        };

        let completed = 1;
        if (onboarding.hasSiteAudit) completed += 1;
        if (onboarding.hasKeywords) completed += 1;
        if (onboarding.hasGeoProfile) completed += 1;
        if (onboarding.hasReviewedOpportunity) completed += 1;

        onboarding.completedSteps = completed;
        onboarding.percentage = Math.round((completed / 5) * 100);

        return sendApiSuccess(req, res, {
            project: {
                id: project._id,
                name: project.name || project.domain,
                domain: project.domain,
                url: project.url,
                country: project.country,
                language: project.language,
            },
            healthScore,
            technical: {
                healthScore,
                issuesCount: technicalIssuesCount,
                auditedPagesCount,
                lastAuditAt: latestSiteAudit?.completedAt || latestSiteAudit?.createdAt || null,
            },
            rankings: {
                trackedKeywordsCount,
                keywordsTop10Count,
                recentRankings: recentRankings.slice(0, 5),
            },
            geo: {
                hasProfile: Boolean(profile),
                shareOfMentions,
                brandMentionsCount: youAiMentions,
                competitorMentionsCount: competitorAiMentions,
                lastRunAt: latestAiRun?.completedAt || latestAiRun?.createdAt || null,
            },
            opportunities: {
                totalOpen: opportunities.length,
                criticalCount,
                highCount,
                topOpportunities,
            },
            onboarding,
        });
    } catch (error) {
        console.error("[OverviewController] Error loading project overview:", error);
        return sendApiError(req, res, {
            status: 500,
            code: "OVERVIEW_LOAD_FAILED",
            message: "No pudimos cargar la visión general del proyecto.",
        });
    }
};
