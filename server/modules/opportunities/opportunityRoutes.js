import express from "express";
import { authMiddleware } from "../../middleware/auth.js";
import {
    listOpportunities,
    getOpportunity,
    evaluateOpportunities,
    updateOpportunityStatus,
    generateSolution,
} from "./opportunityController.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/", listOpportunities);
router.get("/:id", getOpportunity);
router.post("/evaluate", evaluateOpportunities);
router.patch("/:id", updateOpportunityStatus);
router.post("/:id/solution", generateSolution);

export default router;
