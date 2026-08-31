import { sendApiError } from "../utils/apiResponse.js";

const hits = new Map();

// Limpia entradas antiguas cada 10 minutos
setInterval(() => {
    const now = Date.now();
    for (const [key, record] of hits.entries()) {
        if (now > record.resetTime) {
            hits.delete(key);
        }
    }
}, 10 * 60_000);

export const createRateLimiter = ({ windowMs = 60_000, max = 60, message = "Demasiadas solicitudes. Por favor espera un momento." }) => {
    return (req, res, next) => {
        const ip = req.headers["x-forwarded-for"] || req.socket.remoteAddress || "127.0.0.1";
        const key = `${req.path}:${ip}`;
        const now = Date.now();

        const record = hits.get(key) || { count: 0, resetTime: now + windowMs };

        if (now > record.resetTime) {
            record.count = 0;
            record.resetTime = now + windowMs;
        }

        record.count += 1;
        hits.set(key, record);

        res.setHeader("X-RateLimit-Limit", max);
        res.setHeader("X-RateLimit-Remaining", Math.max(0, max - record.count));
        res.setHeader("X-RateLimit-Reset", Math.ceil(record.resetTime / 1000));

        if (record.count > max) {
            return sendApiError(req, res, {
                status: 429,
                code: "RATE_LIMIT_EXCEEDED",
                message,
            });
        }

        next();
    };
};

export const authRateLimiter = createRateLimiter({
    windowMs: 15 * 60_000,
    max: 20,
    message: "Demasiados intentos de acceso. Por seguridad, espera 15 minutos.",
});

export const apiRateLimiter = createRateLimiter({
    windowMs: 60_000,
    max: 120,
    message: "Límite de solicitudes por minuto alcanzado.",
});
