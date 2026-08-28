import express from "express";
import { requireAuth } from "../../middleware/authMiddleware.js";
import { getProjectOverview } from "./overviewController.js";

const router = express.Router();

router.get("/", requireAuth, getProjectOverview);

export default router;
