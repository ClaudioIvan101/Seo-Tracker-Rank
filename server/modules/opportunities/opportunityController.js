import mongoose from "mongoose";
import Opportunity from "../../models/Opportunity.js";
import { evaluateOpportunitiesForProject } from "./opportunityEvaluationService.js";
import { generateOpportunitySolution } from "./opportunityAiSolutionService.js";
import { sendApiError, sendApiSuccess } from "../../utils/apiResponse.js";

const getUserId = (req) => req.user?.id || req.user?._id || req.user;

export const listOpportunities = async (req, res) => {
    const userId = getUserId(req);
    const { projectId, status, category } = req.query;

    if (!projectId || !mongoose.isValidObjectId(projectId)) {
        return sendApiError(req, res, { status: 400, code: "INVALID_PROJECT", message: "Proyecto inválido o faltante." });
    }

    try {
        const query = { userId, projectId };
        if (status && status !== "all") query.status = status;
        if (category && category !== "all") query.category = category;

        let opportunities = await Opportunity.find(query).sort({ score: -1, createdAt: -1 });

        // Si no hay oportunidades aún, realizar una evaluación inicial automática
        if (!opportunities.length && (!status || status === "all") && (!category || category === "all")) {
            opportunities = await evaluateOpportunitiesForProject({ userId, projectId });
        }

        return sendApiSuccess(req, res, { opportunities });
    } catch (error) {
        return sendApiError(req, res, {
            status: error.statusCode || 500,
            code: error.code || "OPPORTUNITIES_FETCH_FAILED",
            message: error.message || "No pudimos obtener las oportunidades.",
        });
    }
};

export const getOpportunity = async (req, res) => {
    const userId = getUserId(req);
    const { id } = req.params;

    if (!id || !mongoose.isValidObjectId(id)) {
        return sendApiError(req, res, { status: 404, code: "OPPORTUNITY_NOT_FOUND", message: "Oportunidad no encontrada." });
    }

    try {
        const opportunity = await Opportunity.findOne({ _id: id, userId });
        if (!opportunity) {
            return sendApiError(req, res, { status: 404, code: "OPPORTUNITY_NOT_FOUND", message: "Oportunidad no encontrada." });
        }
        return sendApiSuccess(req, res, { opportunity });
    } catch (error) {
        return sendApiError(req, res, {
            status: error.statusCode || 500,
            code: error.code || "OPPORTUNITY_FETCH_FAILED",
            message: error.message || "No pudimos obtener el detalle de la oportunidad.",
        });
    }
};

export const evaluateOpportunities = async (req, res) => {
    const userId = getUserId(req);
    const { projectId } = req.body || {};

    if (!projectId || !mongoose.isValidObjectId(projectId)) {
        return sendApiError(req, res, { status: 400, code: "INVALID_PROJECT", message: "Proyecto inválido o faltante." });
    }

    try {
        const opportunities = await evaluateOpportunitiesForProject({ userId, projectId });
        return sendApiSuccess(req, res, { opportunities, total: opportunities.length });
    } catch (error) {
        return sendApiError(req, res, {
            status: error.statusCode || 500,
            code: error.code || "OPPORTUNITIES_EVALUATION_FAILED",
            message: error.message || "No pudimos evaluar las oportunidades.",
        });
    }
};

export const updateOpportunityStatus = async (req, res) => {
    const userId = getUserId(req);
    const { id } = req.params;
    const { status } = req.body || {};

    if (!id || !mongoose.isValidObjectId(id)) {
        return sendApiError(req, res, { status: 404, code: "OPPORTUNITY_NOT_FOUND", message: "Oportunidad no encontrada." });
    }

    const validStatuses = ["open", "in_progress", "completed", "dismissed"];
    if (!status || !validStatuses.includes(status)) {
        return sendApiError(req, res, { status: 400, code: "INVALID_STATUS", message: "Estado de oportunidad inválido." });
    }

    try {
        const opportunity = await Opportunity.findOneAndUpdate(
            { _id: id, userId },
            { $set: { status } },
            { returnDocument: 'after' },

        );
        if (!opportunity) {
            return sendApiError(req, res, { status: 404, code: "OPPORTUNITY_NOT_FOUND", message: "Oportunidad no encontrada." });
        }
        return sendApiSuccess(req, res, { opportunity });
    } catch (error) {
        return sendApiError(req, res, {
            status: error.statusCode || 500,
            code: error.code || "OPPORTUNITY_UPDATE_FAILED",
            message: error.message || "No pudimos actualizar el estado de la oportunidad.",
        });
    }
};

export const generateSolution = async (req, res) => {
    const userId = getUserId(req);
    const { id } = req.params;

    if (!id || !mongoose.isValidObjectId(id)) {
        return sendApiError(req, res, { status: 404, code: "OPPORTUNITY_NOT_FOUND", message: "Oportunidad no encontrada." });
    }

    try {
        const opportunity = await generateOpportunitySolution({ userId, opportunityId: id });
        return sendApiSuccess(req, res, { opportunity, solution: opportunity.aiSolution });
    } catch (error) {
        return sendApiError(req, res, {
            status: error.statusCode || 500,
            code: error.code || "SOLUTION_GENERATION_FAILED",
            message: error.message || "No pudimos generar la solución con IA.",
        });
    }
};
