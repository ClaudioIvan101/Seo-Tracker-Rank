import express from "express";
import { auth } from "../../middleware/auth.js";
import { connectGoogle, disconnectGoogle, getGscOverview, googleCallback, listProperties, selectProperty, syncGsc } from "./gscController.js";

const gscRouter = express.Router();
gscRouter.get("/callback", googleCallback);
gscRouter.use(auth);
gscRouter.get("/connect", connectGoogle);
gscRouter.get("/properties", listProperties);
gscRouter.post("/property", selectProperty);
gscRouter.post("/sync", syncGsc);
gscRouter.get("/overview", getGscOverview);
gscRouter.delete("/connection", disconnectGoogle);
export default gscRouter;
