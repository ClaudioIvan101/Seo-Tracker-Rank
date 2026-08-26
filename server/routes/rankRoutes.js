import express from "express";
import { auth } from "../middleware/auth.js";
import { addKeyword, deleteTrackedKeyword, getKeywords, getKeyword, refreshKeyword, toggleTracking } from "../controllers/rankController.js";

const rankRouter = express.Router();

rankRouter.post("/add", auth, addKeyword);
rankRouter.get("/list", auth, getKeywords);
rankRouter.get("/:id", auth, getKeyword);
rankRouter.post("/:id/refresh", auth, refreshKeyword);
rankRouter.post("/:id/toggle", auth, toggleTracking);
rankRouter.put("/:id/toggle", auth, toggleTracking);
rankRouter.delete("/:id", auth, deleteTrackedKeyword);
rankRouter.delete("/:id/delete", auth, deleteTrackedKeyword);

export default rankRouter;