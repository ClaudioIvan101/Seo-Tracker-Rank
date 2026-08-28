import jwt from "jsonwebtoken";
import { sendApiError } from "../utils/apiResponse.js";

export const auth = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return sendApiError(req, res, {
                status: 401,
                code: "AUTH_REQUIRED",
                message: "Iniciá sesión para continuar.",
            });
        }

        const token = authHeader.split(" ")[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        next();
    } catch (error) {
        console.error("Auth middleware error: ", error.message);
        return sendApiError(req, res, {
            status: 401,
            code: "AUTH_INVALID",
            message: "Tu sesión venció. Iniciá sesión nuevamente.",
        });
    }
};

export const protect = auth;
export const authMiddleware = auth;

export default auth;
