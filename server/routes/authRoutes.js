import express from "express";
import { auth, protect } from "../middleware/auth.js";
import { Register, Login, getUser } from "../controllers/authController.js"

const authRouter = express.Router();


authRouter.post("/register", Register);
authRouter.post("/login", Login);
authRouter.get("/user", auth, getUser);

export default authRouter;