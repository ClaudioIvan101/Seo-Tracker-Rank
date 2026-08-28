import express from "express";
import { runScheduledJobs } from "../jobs/jobController.js";

const internalRouter = express.Router();

internalRouter.get("/jobs/run", runScheduledJobs);

export default internalRouter;
