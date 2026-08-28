import mongoose from "mongoose";
import Analysis from "../models/Analysis.js";
import Project from "../models/Project.js";
import { runInitialPageAnalysis } from "../services/analysisRunService.js";

const getUserId = (req) => req.user?.id || req.user?._id || req.user;

export const analyzeUrl = async (req, res) => {
    try {
        const { url, projectId, scope = "page" } = req.body;
        if (!url || !projectId) return res.status(400).json({ success: false, message: "URL y proyecto son obligatorios" });
        if (scope !== "page") return res.status(400).json({ success: false, message: "La auditoría de sitio se habilitará en el siguiente bloque" });
        if (!mongoose.isValidObjectId(projectId)) return res.status(400).json({ success: false, message: "Proyecto inválido" });

        // validate URL format
        let validUrl;
        try {
            const parsedUrl = new URL(url.startsWith("http") ? url : `https://${url}`);
            validUrl = parsedUrl.href;
        } catch (error) {
            return res.status(400).json({ success: false, message: "Invalid URL format" });
        }

        const userId = getUserId(req);

        const project = await Project.findOne({ _id: projectId, userId });
        if (!project) return res.status(404).json({ success: false, message: "Proyecto no encontrado" });

        const targetDomain = new URL(validUrl).hostname.replace(/^www\./i, "").toLowerCase();
        if (targetDomain !== project.domain) {
            return res.status(400).json({ success: false, message: "La URL debe pertenecer al dominio del proyecto" });
        }

        const analysis = await Analysis.create({
            userId,
            projectId,
            url: validUrl,
            scope,
            status: "queued",
            scoringStatus: "pending",
        });

        void runInitialPageAnalysis({ analysisId: analysis._id });
        return res.status(202).json({ success: true, analysisId: analysis._id, status: analysis.status });
    } catch (error) {
        console.error("Error analyzing URL:", error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// Get all analyses for user (paginated)
export const getAnalyses = async (req, res) => {
    try {
        const userId = getUserId(req);
        const { projectId } = req.query;
        if (!projectId || !mongoose.isValidObjectId(projectId)) {
            return res.status(400).json({ success: false, message: "Proyecto inválido" });
        }
        const project = await Project.exists({ _id: projectId, userId });
        if (!project) return res.status(404).json({ success: false, message: "Proyecto no encontrado" });
        const page = parseInt(req.query.page) || 1;
        const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 50);
        const skip = (page - 1) * limit;

        const query = { userId, projectId };

        const analyses = await Analysis.find(query)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        const total = await Analysis.countDocuments(query);
        return res.json({
            success: true,
            analyses,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error("Error getting analyses:", error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// Get analysis by id
export const getAnalysisById = async (req, res) => {
    try {
        const userId = getUserId(req);
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(404).json({ success: false, message: "Análisis no encontrado" });
        }
        const analysis = await Analysis.findOne({ _id: req.params.id, userId });
        if (!analysis) return res.status(404).json({ success: false, message: "Analysis not found" });
        return res.json({ success: true, analysis });
    } catch (error) {
        console.error("Error getting analysis by id:", error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// Delete analysis
export const deleteAnalysis = async (req, res) => {
    try {
        const userId = getUserId(req);
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(404).json({ success: false, message: "Análisis no encontrado" });
        }
        const analysis = await Analysis.findOne({ _id: req.params.id, userId });
        if (!analysis) return res.status(404).json({ success: false, message: "Analysis not found" });
        await analysis.deleteOne();
        return res.json({ success: true, message: "Analysis deleted" });
    } catch (error) {
        console.error("Error deleting analysis:", error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};
