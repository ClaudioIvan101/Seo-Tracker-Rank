const stringValue = (value) => typeof value === "string" ? value.trim() : "";

const nonNegativeInteger = (value, fallback = 0) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed) : fallback;
};

const normalizeMetaData = (metaData = {}) => ({
    title: stringValue(metaData.title),
    description: stringValue(metaData.description),
    canonicalUrl: stringValue(metaData.canonicalUrl),
    robots: stringValue(metaData.robots),
    ogTitle: stringValue(metaData.ogTitle),
    ogDescription: stringValue(metaData.ogDescription),
    ogType: stringValue(metaData.ogType),
    ogImage: stringValue(metaData.ogImage),
    twitterCard: stringValue(metaData.twitterCard),
    viewport: stringValue(metaData.viewport),
    charset: stringValue(metaData.charset),
    xRobotsTag: stringValue(metaData.xRobotsTag),
});

const normalizeHeadings = (headings = {}) => ({
    h1: nonNegativeInteger(headings.h1),
    h2: nonNegativeInteger(headings.h2),
    h3: nonNegativeInteger(headings.h3),
    h4: nonNegativeInteger(headings.h4),
    h5: nonNegativeInteger(headings.h5),
    h6: nonNegativeInteger(headings.h6),
    h1Texts: Array.isArray(headings.h1Texts)
        ? headings.h1Texts.map(stringValue).filter(Boolean)
        : [],
});

const normalizeLinks = (links = {}) => {
    const internal = nonNegativeInteger(links.internal);
    const external = nonNegativeInteger(links.external);

    return {
        internal,
        external,
        total: Math.max(nonNegativeInteger(links.total), internal + external),
    };
};

const normalizeImages = (images = {}) => {
    const total = nonNegativeInteger(images.total);
    const missingAlt = Math.min(nonNegativeInteger(images.missingAlt), total);

    return {
        total,
        missingAlt,
        withAlt: total - missingAlt,
    };
};

export const normalizePageSnapshot = ({
    requestedUrl,
    finalUrl,
    httpStatus,
    contentType,
    loadTime,
    rawSnapshot = {},
}) => ({
    url: stringValue(requestedUrl),
    finalUrl: stringValue(finalUrl) || stringValue(requestedUrl),
    httpStatus: nonNegativeInteger(httpStatus),
    contentType: stringValue(contentType),
    loadTime: nonNegativeInteger(loadTime),
    metaData: normalizeMetaData(rawSnapshot.metaData),
    headings: normalizeHeadings(rawSnapshot.headings),
    links: normalizeLinks(rawSnapshot.links),
    images: normalizeImages(rawSnapshot.images),
    wordCount: nonNegativeInteger(rawSnapshot.wordCount),
    pageSize: nonNegativeInteger(rawSnapshot.pageSize),
});

export const extractPageSnapshot = async ({ page, requestedUrl, response, loadTime }) => {
    const rawSnapshot = await page.evaluate(() => {
        const getMeta = (name) => {
            const tag = document.querySelector(`meta[name="${name}"], meta[property="${name}"]`);
            return tag?.getAttribute("content") || "";
        };

        const h1Elements = Array.from(document.querySelectorAll("h1"));
        const links = Array.from(document.querySelectorAll("a[href]"));
        const currentHost = window.location.hostname;
        let internal = 0;
        let external = 0;

        for (const link of links) {
            const rawHref = link.getAttribute("href") || "";
            try {
                const href = new URL(rawHref, document.baseURI);
                if (href.protocol !== "http:" && href.protocol !== "https:") continue;
                if (href.hostname === currentHost) internal += 1;
                else external += 1;
            } catch {
                // Invalid and non-navigable href values are excluded from SEO link metrics.
            }
        }

        const images = Array.from(document.querySelectorAll("img"));
        const missingAlt = images.filter((image) => !(image.getAttribute("alt") || "").trim()).length;
        const visibleText = document.body?.innerText || "";

        return {
            metaData: {
                title: document.title || "",
                description: getMeta("description"),
                canonicalUrl: document.querySelector("link[rel='canonical']")?.href || "",
                robots: getMeta("robots"),
                ogTitle: getMeta("og:title"),
                ogDescription: getMeta("og:description"),
                ogType: getMeta("og:type"),
                ogImage: getMeta("og:image"),
                twitterCard: getMeta("twitter:card"),
                viewport: getMeta("viewport"),
                charset: document.querySelector("meta[charset]")?.getAttribute("charset") || document.characterSet || "",
            },
            headings: {
                h1: h1Elements.length,
                h2: document.querySelectorAll("h2").length,
                h3: document.querySelectorAll("h3").length,
                h4: document.querySelectorAll("h4").length,
                h5: document.querySelectorAll("h5").length,
                h6: document.querySelectorAll("h6").length,
                h1Texts: h1Elements.map((heading) => heading.textContent?.trim() || "").filter(Boolean),
            },
            links: { internal, external, total: internal + external },
            images: { total: images.length, missingAlt },
            wordCount: visibleText.split(/\s+/).filter(Boolean).length,
            pageSize: document.documentElement.outerHTML.length,
        };
    });

    const snapshot = normalizePageSnapshot({
        requestedUrl,
        finalUrl: page.url(),
        httpStatus: response?.status() || 0,
        contentType: response?.headers()?.["content-type"] || "",
        loadTime,
        rawSnapshot,
    });
    snapshot.metaData.xRobotsTag = response?.headers()?.["x-robots-tag"] || "";
    return snapshot;
};
