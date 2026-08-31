// The legacy tracker used browser automation to scrape Google. It is retained
// only so old, unmounted modules fail safely while rankings use DataForSEO.
export async function rankTracker() {
    return {
        success: false,
        error: "El rastreador histórico está deshabilitado. Usá el módulo de rankings con DataForSEO.",
    };
}

export default rankTracker;
