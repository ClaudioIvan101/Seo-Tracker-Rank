const hasValue = (value) => typeof value === "string" && value.trim().length > 0;

/**
 * Returns configuration booleans only. It deliberately never returns a secret
 * or credential value to the client.
 */
export const getIntegrationStatus = (env = process.env) => {
    const dataForSeoConfigured = hasValue(env.DATAFORSEO_LOGIN) && hasValue(env.DATAFORSEO_PASSWORD);
    const googleSearchConsoleConfigured = [
        env.GOOGLE_OAUTH_CLIENT_ID,
        env.GOOGLE_OAUTH_CLIENT_SECRET,
        env.GOOGLE_OAUTH_REDIRECT_URI,
        env.GOOGLE_TOKEN_ENCRYPTION_KEY,
    ].every(hasValue);
    const aiResultStorageConfigured = hasValue(env.AI_RESULT_ENCRYPTION_KEY);

    return {
        database: { configured: hasValue(env.MONGODB_URI) },
        payments: {
            configured: hasValue(env.MP_ACCESS_TOKEN) && hasValue(env.MP_WEBHOOK_SECRET),
        },
        siteAudit: { pageSpeedConfigured: hasValue(env.PAGESPEED_API_KEY) },
        rankings: { configured: dataForSeoConfigured, provider: "DataForSEO" },
        googleSearchConsole: { configured: googleSearchConsoleConfigured },
        aiVisibility: {
            responseStorageConfigured: aiResultStorageConfigured,
            providers: {
                dataForSeo: dataForSeoConfigured,
                openai: hasValue(env.OPENAI_API_KEY),
                gemini: hasValue(env.GEMINI_API_KEY) && !env.GEMINI_API_KEY.trim().startsWith("AQ."),
                perplexity: hasValue(env.PERPLEXITY_API_KEY),
            },
        },
        jobs: { cronConfigured: hasValue(env.CRON_SECRET) },
    };
};
