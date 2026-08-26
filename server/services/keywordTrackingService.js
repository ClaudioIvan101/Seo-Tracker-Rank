import KeywordTracking from "../models/keywordTracking.js";
import { rankTracker } from "./rankTrackerService.js";


export async function keywordTracking(tracking) {
    try {
        let result;
        // try up to 2 times for reliability

        for (let attempt = 1; attempt <= 2; attempt++) {
            result = await rankTracker(tracking.keyword, tracking.domain);
            if (result && result.success && result.data.totalResultsScanned > 0) break;
            if (attempt < 2) await new Promise(resolve => setTimeout(resolve, (result && result.success) ? 3000 : 5000));
        }

        const doc = (await KeywordTracking.findById(tracking._id)) || tracking;

        if (result && result.success) {
            const prev = doc.currentPosition;
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            doc.currentPosition = result.data.position;
            doc.currentPage = result.data.page;
            doc.competitors = result.data.competitors || [];
            doc.lastChecked = new Date();
            doc.status = "completed";
            // Update stats
            doc.positionChange = prev && result.data.position ? prev - result.data.position : 0;
            if (result.data.position && (!doc.bestPosition || result.data.position < doc.bestPosition)) {
                doc.bestPosition = result.data.position;
            }
            // update history
            const historyEntry = {
                date: today,
                position: result.data.position,
                page: result.data.page || 1,
                status: doc.status,
                snippet: result.data.snippet || ""
            };
            doc.rankHistory = doc.rankHistory || [];
            const idx = doc.rankHistory.findIndex(
                h => h.date && new Date(h.date).toDateString() === today.toDateString()
            );

            if (idx !== -1) {
                // update existing entry
                doc.rankHistory[idx] = historyEntry;
            } else {
                // add new entry
                doc.rankHistory.push(historyEntry);
            }
        } else {
            doc.status = "failed";
        }
        await doc.save();
        return result;

    } catch (error) {
        console.error("Error tracking keywords:", error.message);
        try {
            await KeywordTracking.findByIdAndUpdate(tracking._id, { status: "failed" });
        } catch (e) { }
        return { success: false, message: error.message };
    }
}

export default keywordTracking;