import express from "express";
import { auth } from "../middleware/auth.js";
import { Register, Login, getUser } from "../controllers/authController.js";
import { authRateLimiter } from "../middleware/rateLimitMiddleware.js";

const authRouter = express.Router();

authRouter.post("/register", authRateLimiter, Register);
authRouter.post("/login", authRateLimiter, Login);
authRouter.get("/user", auth, getUser);

export default authRouter;