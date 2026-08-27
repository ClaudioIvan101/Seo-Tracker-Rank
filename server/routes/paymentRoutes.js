import express from "express";
import { receiveMercadoPagoWebhook } from "../controllers/paymentController.js";

const paymentRouter = express.Router();

paymentRouter.post("/webhook", receiveMercadoPagoWebhook);

export default paymentRouter;
