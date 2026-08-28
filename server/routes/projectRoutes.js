import express from "express";
import auth from "../middleware/auth.js";
import { createProject, listProjects } from "../controllers/projectController.js";

const projectRouter = express.Router();

projectRouter.get("/", auth, listProjects);
projectRouter.post("/", auth, createProject);

export default projectRouter;
