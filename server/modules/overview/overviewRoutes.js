import express from "express";
import { auth } from "../../middleware/auth.js";
import { getProjectOverview } from "./overviewController.js";

const router = express.Router();

router.get("/", auth, getProjectOverview);

export default router;
