import express from "express";
import { auth } from "../../middleware/auth.js";
import { getAuditByJob } from "../jobs/jobController.js";

const auditRouter = express.Router();

auditRouter.get("/:jobId", auth, getAuditByJob);

export default auditRouter;
