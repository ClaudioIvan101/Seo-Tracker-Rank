import User from "../models/User.js";
import Project from "../models/Project.js";
import Keyword from "../models/Keyword.js";
import AiPrompt from "../models/AiPrompt.js";
import AiVisibilityRun from "../models/AiVisibilityRun.js";
import { JOB_LIMITS } from "../config/planLimits.js";

export class PlanLimitError extends Error {
    constructor(message, details = {}) {
        super(message);
        this.name = "PlanLimitError";
        this.statusCode = 403;
        this.code = "PLAN_LIMIT_REACHED";
        this.details = details;
    }
}

export const getUserPlan = async (userId) => {
    const user = await User.findById(userId).select("plan subscriptionStatus");
    return user?.plan === "pro" ? "pro" : "free";
};

export const assertCanCreateProject = async (userId) => {
    const plan = await getUserPlan(userId);
    const maxProjects = plan === "pro" ? 5 : 1;
    const currentCount = await Project.countDocuments({ userId });

    if (currentCount >= maxProjects) {
        throw new PlanLimitError(
            `Has alcanzado el límite de ${maxProjects} proyecto(s) permitido(s) en tu plan ${plan.toUpperCase()}.`,
            { currentCount, maxProjects, plan, upgradeRequired: plan === "free" },
        );
    }
};

export const assertCanAddKeyword = async (userId, projectId) => {
    const plan = await getUserPlan(userId);
    const maxKeywords = JOB_LIMITS.rank_check.maxKeywords[plan] || 10;
    const currentCount = await Keyword.countDocuments({ userId, projectId, active: true });

    if (currentCount >= maxKeywords) {
        throw new PlanLimitError(
            `Has alcanzado el límite de ${maxKeywords} keywords activas para este proyecto en tu plan ${plan.toUpperCase()}.`,
            { currentCount, maxKeywords, plan, upgradeRequired: plan === "free" },
        );
    }
};

export const assertCanActivatePrompt = async ({ userId, projectId, excludingPromptId = null }) => {
    const plan = await getUserPlan(userId);
    const maxPrompts = JOB_LIMITS.ai_visibility_run.maxPrompts[plan] || 5;
    const query = { userId, projectId, active: true };
    if (excludingPromptId) query._id = { $ne: excludingPromptId };

    const currentCount = await AiPrompt.countDocuments(query);
    if (currentCount >= maxPrompts) {
        throw new PlanLimitError(
            `Has alcanzado el límite de ${maxPrompts} prompts activos en tu plan ${plan.toUpperCase()}.`,
            { currentCount, maxPrompts, plan, upgradeRequired: plan === "free" },
        );
    }
};

export const assertCanRunAiVisibility = async ({ userId, executionsToRun = 1 }) => {
    const plan = await getUserPlan(userId);
    const maxMonthly = JOB_LIMITS.ai_visibility_run.maxProviderExecutionsPerMonth[plan] || 6;

    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const monthlyRuns = await AiVisibilityRun.find({
        userId,
        createdAt: { $gte: startOfMonth },
    }).select("completedExecutions plannedExecutions");

    const usedExecutions = monthlyRuns.reduce(
        (sum, r) => sum + (r.completedExecutions || r.plannedExecutions || 0),
        0,
    );

    if (usedExecutions + executionsToRun > maxMonthly) {
        throw new PlanLimitError(
            `Has alcanzado tu cuota mensual de consultas GEO (${usedExecutions}/${maxMonthly} utilizadas).`,
            { usedExecutions, maxMonthly, executionsToRun, plan, upgradeRequired: plan === "free" },
        );
    }
};
