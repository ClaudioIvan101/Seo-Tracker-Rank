import express from "express";
import { auth } from "../../middleware/auth.js";
import { cancelRun, createPrompt, createRun, deletePrompt, generatePrompts, getProfile, getProviderResult, getRun, listPrompts, listRuns, saveProfile, updatePrompt } from "./aiVisibilityController.js";

const aiVisibilityRouter = express.Router();
aiVisibilityRouter.use(auth);
aiVisibilityRouter.get("/profile", getProfile);
aiVisibilityRouter.put("/profile", saveProfile);
aiVisibilityRouter.get("/prompts", listPrompts);
aiVisibilityRouter.post("/prompts/generate", generatePrompts);
aiVisibilityRouter.post("/prompts", createPrompt);
aiVisibilityRouter.patch("/prompts/:promptId", updatePrompt);
aiVisibilityRouter.delete("/prompts/:promptId", deletePrompt);
aiVisibilityRouter.post("/runs", createRun);
aiVisibilityRouter.get("/runs", listRuns);
aiVisibilityRouter.post("/runs/:runId/cancel", cancelRun);
aiVisibilityRouter.get("/runs/:runId", getRun);
aiVisibilityRouter.get("/results/:resultId", getProviderResult);
export default aiVisibilityRouter;
