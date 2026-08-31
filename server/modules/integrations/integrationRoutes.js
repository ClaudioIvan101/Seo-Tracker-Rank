import express from "express";
import { auth } from "../../middleware/auth.js";
import { getStatus } from "./integrationController.js";

const integrationRouter = express.Router();
integrationRouter.use(auth);
integrationRouter.get("/status", getStatus);

export default integrationRouter;
