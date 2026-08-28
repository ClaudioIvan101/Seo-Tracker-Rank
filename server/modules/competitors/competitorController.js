import mongoose from "mongoose";
import { getCompetitorComparison } from "./competitorComparisonService.js";
import { sendApiError, sendApiSuccess } from "../../utils/apiResponse.js";

const getUserId = (req) => req.user?.id || req.user?._id || req.user;

export const getComparison = async (req, res) => {
    const userId = getUserId(req);
    const { projectId } = req.query;

    if (!projectId || !mongoose.isValidObjectId(projectId)) {
        return sendApiError(req, res, { status: 400, code: "INVALID_PROJECT", message: "Proyecto inválido o faltante." });
    }

    try {
        const comparison = await getCompetitorComparison({ userId, projectId });
        return sendApiSuccess(req, res, { comparison });
    } catch (error) {
        return sendApiError(req, res, {
            status: error.statusCode || 500,
            code: error.code || "COMPETITOR_COMPARISON_FAILED",
            message: error.message || "No pudimos obtener la comparativa de competidores.",
        });
    }
};
