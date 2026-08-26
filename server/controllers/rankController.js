import mongoose from "mongoose";
import KeywordTracking from "../models/keywordTracking.js";
import keywordTracking from "../services/keywordTrackingService.js";

const getUserId = (req) => req.user?.id || req.user?._id || req.user;

// Add a keyword to track
export const addKeyword = async (req, res) => {
    try {
        const userId = getUserId(req);
        const { keyword, url } = req.body;
        if (!keyword || !url) {
            return res.status(400).json({ success: false, message: "Por favor ingresa tanto la palabra clave como la URL" });
        }
        // Extract domain from URL 
        let domain;
        try {
            const urlObj = new URL(url.startsWith("http") ? url : `http://${url}`);
            domain = urlObj.hostname.replace(/^www\./, '');
            if (!domain) throw new Error("Invalid domain");
        } catch (error) {
            return res.status(400).json({ success: false, message: "Formato de URL inválido" });
        }

        // check if already tracking this keyword+domain
        const existingKeyword = await KeywordTracking.findOne({ userId, keyword: keyword.toLowerCase().trim(), domain });
        if (existingKeyword) {
            return res.status(400).json({ success: false, message: `La keyword "${keyword}" ya está siendo rastreada para "${domain}"` });
        }

        // create tracking entry 
        const tracking = await KeywordTracking.create({
            userId,
            keyword: keyword.toLowerCase().trim(),
            url: url.startsWith("http") ? url : `http://${url}`,
            domain,
            status: "checking",
        });
        res.status(201).json({ success: true, message: "Keyword added successfully", tracking });
        keywordTracking(tracking);
    } catch (error) {
        console.error("Error adding keyword:", error.message);
        return res.status(500).json({ success: false, message: "Error al agregar keyword" });
    }
};

// Get all tracked keywords for user
export const getKeywords = async (req, res) => {
    try {
        const userId = getUserId(req);
        const keywords = await KeywordTracking.find({ 
            $or: [{ userId }, { userId: { $in: [null, undefined] } }] 
        })
            .sort({ createdAt: -1 })
            .select("-rankHistory");
        res.status(200).json({ success: true, keywords });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Error getting tracked keywords" });
    }
};

// Get a single tracked keyword
export const getKeyword = async (req, res) => {
    try {
        const userId = getUserId(req);
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(404).json({ success: false, message: "Keyword ID no válido" });
        }

        let keyword = await KeywordTracking.findOne({ _id: id, userId });
        if (!keyword) {
            // Check for legacy record created without userId
            const legacy = await KeywordTracking.findOne({ _id: id, userId: { $in: [null, undefined] } });
            if (legacy) {
                legacy.userId = userId;
                await legacy.save();
                keyword = legacy;
            }
        }

        if (!keyword) {
            return res.status(404).json({ success: false, message: "Keyword not found" });
        }
        res.status(200).json({ success: true, keyword, tracking: keyword });
    } catch (error) {
        console.error("Error getting keyword:", error.message);
        return res.status(500).json({ success: false, message: "Error getting tracked keyword" });
    }
};

// Toggle tracking active/inactive
export const toggleTracking = async (req, res) => {
    try {
        const userId = getUserId(req);
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(404).json({ success: false, message: "Keyword ID no válido" });
        }

        const tracking = await KeywordTracking.findOne({ 
            _id: id, 
            $or: [{ userId }, { userId: { $in: [null, undefined] } }] 
        });
        if (!tracking) {
            return res.status(404).json({ success: false, message: "Keyword not found" });
        }
        tracking.active = !tracking.active;
        if (!tracking.userId) tracking.userId = userId;
        await tracking.save();
        res.status(200).json({ success: true, message: "Tracking toggled successfully", tracking });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Error toggling tracking" });
    }
};

// Delete a tracked keyword
export const deleteTrackedKeyword = async (req, res) => {
    try {
        const userId = getUserId(req);
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(404).json({ success: false, message: "Keyword ID no válido" });
        }

        const keyword = await KeywordTracking.findOneAndDelete({ 
            _id: id, 
            $or: [{ userId }, { userId: { $in: [null, undefined] } }] 
        });
        if (!keyword) {
            return res.status(404).json({ success: false, message: "Keyword not found" });
        }
        res.status(200).json({ success: true, message: "Keyword deleted successfully" });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Error deleting keyword" });
    }
};

// Manually refresh a keyword ranking
export const refreshKeyword = async (req, res) => {
    try {
        const userId = getUserId(req);
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(404).json({ success: false, message: "Keyword ID no válido" });
        }

        const tracking = await KeywordTracking.findOne({ 
            _id: id, 
            $or: [{ userId }, { userId: { $in: [null, undefined] } }] 
        });
        if (!tracking) {
            return res.status(404).json({ success: false, message: "Keyword not found" });
        }
        tracking.status = "checking";
        if (!tracking.userId) tracking.userId = userId;
        await tracking.save();
        res.status(200).json({ success: true, keyword: tracking, tracking });
        keywordTracking(tracking);
    } catch (error) {
        return res.status(500).json({ success: false, message: "Error refreshing keyword" });
    }
};


