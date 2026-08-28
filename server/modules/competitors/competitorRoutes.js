import express from "express";
import { authMiddleware } from "../../middleware/auth.js";
import { getComparison } from "./competitorController.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/comparison", getComparison);

export default router;
