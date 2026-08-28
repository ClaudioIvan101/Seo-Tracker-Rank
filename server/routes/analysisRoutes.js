import express from "express";
import auth from "../middleware/auth.js"
import { analyzeUrl, getAnalysisById, getAnalyses, deleteAnalysis } from "../controllers/analysisController.js";
const analysisRouter = express.Router();

analysisRouter.post("/", auth, analyzeUrl);
analysisRouter.get("/", auth, getAnalyses);
analysisRouter.get("/:id", auth, getAnalysisById)
analysisRouter.delete("/:id", auth, deleteAnalysis)


export default analysisRouter;
