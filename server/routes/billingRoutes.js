import express from "express";
import { auth } from "../middleware/auth.js";
import { createProSubscription, getProPlan } from "../controllers/billingController.js";

const billingRouter = express.Router();

billingRouter.get("/plan", getProPlan);
billingRouter.post("/subscriptions", auth, createProSubscription);

export default billingRouter;
