import crypto from "node:crypto";

const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const SITES_URL = "https://www.googleapis.com/webmasters/v3/sites";
const SEARCH_ANALYTICS_URL = (siteUrl) => `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`;
const SCOPES = ["https://www.googleapis.com/auth/webmasters.readonly"];

const getTokenKey = () => {
    if (!process.env.GOOGLE_TOKEN_ENCRYPTION_KEY) {
        const error = new Error("Google token encryption key is not configured");
        error.code = "GOOGLE_NOT_CONFIGURED";
        throw error;
    }
    return crypto.createHash("sha256").update(process.env.GOOGLE_TOKEN_ENCRYPTION_KEY).digest();
};

export const encryptGoogleToken = (plainToken) => {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", getTokenKey(), iv);
    const ciphertext = Buffer.concat([cipher.update(plainToken, "utf8"), cipher.final()]);
    return { ciphertext: ciphertext.toString("base64"), iv: iv.toString("base64"), authTag: cipher.getAuthTag().toString("base64") };
};

export const decryptGoogleToken = (encrypted) => {
    const decipher = crypto.createDecipheriv("aes-256-gcm", getTokenKey(), Buffer.from(encrypted.iv, "base64"));
    decipher.setAuthTag(Buffer.from(encrypted.authTag, "base64"));
    return Buffer.concat([decipher.update(Buffer.from(encrypted.ciphertext, "base64")), decipher.final()]).toString("utf8");
};

export const getGoogleOAuthConfig = () => {
    const { GOOGLE_OAUTH_CLIENT_ID: clientId, GOOGLE_OAUTH_CLIENT_SECRET: clientSecret, GOOGLE_OAUTH_REDIRECT_URI: redirectUri } = process.env;
    if (!clientId || !clientSecret || !redirectUri || !process.env.GOOGLE_TOKEN_ENCRYPTION_KEY) {
        const error = new Error("Google Search Console OAuth is not configured");
        error.code = "GOOGLE_NOT_CONFIGURED";
        throw error;
    }
    return { clientId, clientSecret, redirectUri };
};

const tokenRequest = async (body) => {
    const response = await fetch(GOOGLE_TOKEN_URL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams(body),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) throw new Error(data?.error_description || "Google authorization failed");
    return data;
};

export const createGoogleAuthorizationUrl = (state) => {
    const { clientId, redirectUri } = getGoogleOAuthConfig();
    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    url.search = new URLSearchParams({ client_id: clientId, redirect_uri: redirectUri, response_type: "code", access_type: "offline", prompt: "consent", scope: SCOPES.join(" "), state }).toString();
    return url.toString();
};

export const exchangeGoogleCode = (code) => {
    const { clientId, clientSecret, redirectUri } = getGoogleOAuthConfig();
    return tokenRequest({ code, client_id: clientId, client_secret: clientSecret, redirect_uri: redirectUri, grant_type: "authorization_code" });
};

export const getGoogleAccessToken = async (connection) => {
    const { clientId, clientSecret } = getGoogleOAuthConfig();
    const refreshToken = decryptGoogleToken(connection.refreshToken);
    const tokens = await tokenRequest({ refresh_token: refreshToken, client_id: clientId, client_secret: clientSecret, grant_type: "refresh_token" });
    return tokens.access_token;
};

export const listSearchConsoleProperties = async (accessToken) => {
    const response = await fetch(SITES_URL, { headers: { Authorization: `Bearer ${accessToken}` } });
    const body = await response.json().catch(() => null);
    if (!response.ok) throw new Error(body?.error?.message || "No pudimos listar las propiedades de Search Console.");
    return body?.siteEntry || [];
};

export const propertyCoversProject = (siteUrl, projectUrl) => {
    const project = new URL(projectUrl);
    if (siteUrl.startsWith("sc-domain:")) return project.hostname === siteUrl.slice("sc-domain:".length) || project.hostname.endsWith(`.${siteUrl.slice("sc-domain:".length)}`);
    try {
        const property = new URL(siteUrl);
        return project.href.startsWith(property.href);
    } catch {
        return false;
    }
};

export const querySearchAnalytics = async ({ accessToken, siteUrl, startDate, endDate, dimensions, rowLimit = 1000 }) => {
    const response = await fetch(SEARCH_ANALYTICS_URL(siteUrl), {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ startDate, endDate, type: "web", dimensions, rowLimit, dataState: "final" }),
    });
    const body = await response.json().catch(() => null);
    if (!response.ok) throw new Error(body?.error?.message || "Search Console rechazó la sincronización.");
    return body?.rows || [];
};

export const getGoogleScopes = () => SCOPES;
