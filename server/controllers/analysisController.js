import Analysis from "../models/Analysis.js";
import { analyzeSeoData } from "../services/geminiService.js";
import { scrapeUrl } from "../services/scraperService.js";

const getUserId = (req) => req.user?.id || req.user?._id || req.user;

// Analyze a URL
export const analyzeUrl = async (req, res) => {
    try {
        const { url } = req.body;
        if (!url) return res.status(400).json({ success: false, message: "URL is required" });

        // validate URL format
        let validUrl;
        try {
            const parsedUrl = new URL(url.startsWith("http") ? url : `https://${url}`);
            validUrl = parsedUrl.href;
        } catch (error) {
            return res.status(400).json({ success: false, message: "Invalid URL format" });
        }

        const userId = getUserId(req);

        // Create analysis record with pending status
        const analysis = await Analysis.create({
            userId,
            url: validUrl,
            status: "pending"
        });

        // Send immediate response with analysis ID
        res.json({ success: true, message: "Analysis started", analysisId: analysis._id });

        // run scraping and analysis in background
        (async () => {
            try {
                analysis.status = "processing";
                await analysis.save();

                // 1. Scrape the URL 
                const scrapeResult = await scrapeUrl(validUrl);
                if (!scrapeResult.success) {
                    analysis.status = "failed";
                    analysis.error = scrapeResult.error || "Scraping failed";
                    await analysis.save();
                    return;
                }

                // 2. Analyze content with Gemini 
                const aiResult = await analyzeSeoData(scrapeResult.data);
                if (!aiResult.success) {
                    analysis.status = "failed";
                    analysis.error = aiResult.error || "AI analysis failed";
                    await analysis.save();
                    return;
                }

                // 3. Save results 
                analysis.overallScore = aiResult.data?.overallScore || 0;
                analysis.categories = aiResult.data?.categories || { seo: 0, performance: 0, accessibility: 0, bestPractices: 0 };
                analysis.metaData = scrapeResult.data?.metaData || {};
                analysis.headings = scrapeResult.data?.headings || {};
                analysis.links = scrapeResult.data?.links || {};
                analysis.images = scrapeResult.data?.images || {};
                analysis.keywords = aiResult.data?.keywords || [];
                analysis.issues = aiResult.data?.issues || [];
                analysis.loadTime = scrapeResult.data?.loadTime || 0;
                analysis.pageSize = scrapeResult.data?.pageSize || 0;
                analysis.wordCount = scrapeResult.data?.wordCount || 0;
                analysis.status = "completed";
                await analysis.save();
            } catch (bgError) {
                console.error("Background analysis failed:", bgError);
                analysis.status = "failed";
                analysis.error = bgError.message;
                await analysis.save().catch(() => {});
            }
        })();
    } catch (error) {
        console.error("Error analyzing URL:", error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// Get all analyses for user (paginated)
export const getAnalysis = async (req, res) => {
    try {
        const userId = getUserId(req);
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        const analyses = await Analysis.find({ userId })
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        const total = await Analysis.countDocuments({ userId });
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
        const analysis = await Analysis.findOne({ _id: req.params.id, userId });
        if (!analysis) return res.status(404).json({ success: false, message: "Analysis not found" });
        await analysis.deleteOne();
        return res.json({ success: true, message: "Analysis deleted" });
    } catch (error) {
        console.error("Error deleting analysis:", error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};