import cron from "node-cron";
import KeywordTracking from "../models/keywordTracking.js";
import { keywordTracking } from "../services/keywordTrackingService.js"

export function startRankTrackingCron() {
    cron.schedule("0 6 * * *", async () => {
        try {
            const activeTracking = await KeywordTracking.find({ active: true })
            for (const tracking of activeTracking) {
                tracking.status = "checking"
                await tracking.save()
                const result = await keywordTracking(tracking)
                // Delay between checks to avoid rate limiting
                await new Promise(resolve => setTimeout(resolve, 10000 + Math.random() * 5000))
            }
        } catch (error) {
            console.error(" (CRON) Error tracking rank:", error);
        }
        finally {
            console.log(" (CRON) Finished checking keyword ranks")
        }
    });

} 
