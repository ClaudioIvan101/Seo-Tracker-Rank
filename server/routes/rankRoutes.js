import express from "express";
import { auth } from "../middleware/auth.js";
import { sendApiError } from "../utils/apiResponse.js";

const rankRouter = express.Router();

// Historic KeywordTracking documents are deliberately preserved. The prior
// implementation scraped Google directly, which is not a reliable data source
// for the MVP. Block 6 will replace it with a compliant provider and a new UI.
rankRouter.use(auth);
rankRouter.use((req, res) => sendApiError(req, res, {
    status: 410,
    code: "FEATURE_UNAVAILABLE",
    message: "El rastreador de rankings está temporalmente deshabilitado mientras migramos a una fuente de datos confiable.",
}));

export default rankRouter;
