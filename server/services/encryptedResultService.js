import crypto from "node:crypto";

const MAX_RAW_RESPONSE_BYTES = 120_000;

const getKey = () => {
    if (!process.env.AI_RESULT_ENCRYPTION_KEY) {
        const error = new Error("AI result encryption key is not configured");
        error.code = "AI_VISIBILITY_NOT_CONFIGURED";
        throw error;
    }
    return crypto.createHash("sha256").update(process.env.AI_RESULT_ENCRYPTION_KEY).digest();
};

export const encryptAiResult = (value) => {
    let text = typeof value === "string" ? value : JSON.stringify(value);
    if (Buffer.byteLength(text, "utf8") > MAX_RAW_RESPONSE_BYTES) {
        text = typeof value === "string"
            ? value.slice(0, MAX_RAW_RESPONSE_BYTES)
            : JSON.stringify({ text: String(value.text || "").slice(0, 60_000), rawTruncated: true });
    }
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", getKey(), iv);
    const ciphertext = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
    return { ciphertext: ciphertext.toString("base64"), iv: iv.toString("base64"), authTag: cipher.getAuthTag().toString("base64") };
};

export const decryptAiResult = (encrypted) => {
    if (!encrypted) return "";
    const decipher = crypto.createDecipheriv("aes-256-gcm", getKey(), Buffer.from(encrypted.iv, "base64"));
    decipher.setAuthTag(Buffer.from(encrypted.authTag, "base64"));
    return Buffer.concat([decipher.update(Buffer.from(encrypted.ciphertext, "base64")), decipher.final()]).toString("utf8");
};
