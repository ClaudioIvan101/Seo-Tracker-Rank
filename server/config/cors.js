const splitOrigins = (value) => (value || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

export class CorsOriginDeniedError extends Error {
    constructor(origin) {
        super(`CORS origin denied: ${origin}`);
        this.code = "CORS_ORIGIN_DENIED";
        this.statusCode = 403;
    }
}

export const getAllowedOrigins = () => {
    const configuredOrigins = splitOrigins(process.env.CORS_ORIGINS);
    const developmentOrigins = process.env.NODE_ENV === "production" ? [] : ["http://localhost:5173"];
    return new Set([...configuredOrigins, ...developmentOrigins]);
};

export const isOriginAllowed = (origin) => !origin || getAllowedOrigins().has(origin);

export const corsOptions = {
    origin(origin, callback) {
        if (isOriginAllowed(origin)) {
            callback(null, true);
            return;
        }

        callback(new CorsOriginDeniedError(origin));
    },
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "token", "X-Requested-With"],
};
