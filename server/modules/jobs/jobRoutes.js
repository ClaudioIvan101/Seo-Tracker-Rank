import express from "express";
import { auth } from "../../middleware/auth.js";
import { createPageAudit, getJob, retryJob } from "./jobController.js";

const jobRouter = express.Router();

jobRouter.post("/page-audits", auth, createPageAudit);
jobRouter.get("/:id", auth, getJob);
jobRouter.post("/:id/retry", auth, retryJob);

export default jobRouter;
