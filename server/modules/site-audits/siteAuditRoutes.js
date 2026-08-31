import express from "express";
import { auth } from "../../middleware/auth.js";
import { cancelSiteAudit, createSiteAudit, getLatestSiteAudit, getSiteAudit, getSiteAuditIssues, getSiteAuditPage, getSiteAuditPages } from "./siteAuditController.js";

const siteAuditRouter = express.Router();

siteAuditRouter.post("/", auth, createSiteAudit);
siteAuditRouter.post("/:runId/cancel", auth, cancelSiteAudit);
siteAuditRouter.get("/latest", auth, getLatestSiteAudit);
siteAuditRouter.get("/:runId", auth, getSiteAudit);
siteAuditRouter.get("/:runId/pages", auth, getSiteAuditPages);
siteAuditRouter.get("/:runId/issues", auth, getSiteAuditIssues);
siteAuditRouter.get("/:runId/pages/:pageId", auth, getSiteAuditPage);

export default siteAuditRouter;
