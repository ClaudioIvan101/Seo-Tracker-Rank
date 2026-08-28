import express from "express";
import { auth } from "../../middleware/auth.js";
import { addKeyword, listRankings, refreshRanking, removeKeyword } from "./rankingController.js";

const rankingRouter = express.Router();
rankingRouter.use(auth);
rankingRouter.get("/", listRankings);
rankingRouter.post("/keywords", addKeyword);
rankingRouter.post("/keywords/:keywordId/refresh", refreshRanking);
rankingRouter.delete("/keywords/:keywordId", removeKeyword);
export default rankingRouter;
