import express from "express";
import { auth } from "../middleware/auth.js";
import { createProSubscription, getProPlan, refreshProSubscription } from "../controllers/billingController.js";

const billingRouter = express.Router();

billingRouter.get("/plan", getProPlan);
billingRouter.post("/subscriptions", auth, createProSubscription);
billingRouter.post("/subscriptions/refresh", auth, refreshProSubscription);

export default billingRouter;
