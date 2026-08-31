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

const attribute = (tag, name) => {
    const expression = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'=<>\\x60]+))`, "i");
    const match = tag.match(expression);
    return stringValue(match?.[1] ?? match?.[2] ?? match?.[3]);
};

const decodeHtml = (value) => stringValue(value)
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">");

const textFromHtml = (value) => decodeHtml(stringValue(value)
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " "));

const matchingTags = (html, tagName) => html.match(new RegExp(`<${tagName}\\b[^>]*>`, "gi")) || [];

const tagContents = (html, tagName) => {
    const expression = new RegExp(`<${tagName}\\b[^>]*>([\\s\\S]*?)<\\/${tagName}>`, "gi");
    return [...html.matchAll(expression)].map((match) => textFromHtml(match[1])).filter(Boolean);
};

const metaContent = (metaTags, name) => {
    const expected = name.toLowerCase();
    const tag = metaTags.find((item) => {
        const key = attribute(item, "name") || attribute(item, "property");
        return key.toLowerCase() === expected;
    });
    return tag ? attribute(tag, "content") : "";
};

const absoluteUrl = (value, baseUrl) => {
    try {
        return new URL(value, baseUrl).toString();
    } catch {
        return "";
    }
};

/**
 * Extracts audit signals from the public HTML returned by the origin. It is
 * intentionally server-rendered HTML only: JavaScript is never executed.
 */
export const extractHtmlSnapshot = ({ html, requestedUrl, finalUrl, httpStatus, contentType, loadTime, xRobotsTag }) => {
    const source = typeof html === "string" ? html : "";
    const metaTags = matchingTags(source, "meta");
    const linkTags = matchingTags(source, "link");
    const pageUrl = finalUrl || requestedUrl;
    const h1Texts = tagContents(source, "h1");
    let internal = 0;
    let external = 0;

    for (const tag of matchingTags(source, "a")) {
        const href = absoluteUrl(attribute(tag, "href"), pageUrl);
        if (!href) continue;
        const linkUrl = new URL(href);
        if (linkUrl.protocol !== "http:" && linkUrl.protocol !== "https:") continue;
        if (linkUrl.hostname === new URL(pageUrl).hostname) internal += 1;
        else external += 1;
    }

    const imageTags = matchingTags(source, "img");
    const canonicalTag = linkTags.find((tag) => attribute(tag, "rel").toLowerCase().split(/\s+/).includes("canonical"));
    const titleMatch = source.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);

    const snapshot = normalizePageSnapshot({
        requestedUrl,
        finalUrl,
        httpStatus,
        contentType,
        loadTime,
        rawSnapshot: {
            metaData: {
                title: titleMatch ? textFromHtml(titleMatch[1]) : "",
                description: metaContent(metaTags, "description"),
                canonicalUrl: canonicalTag ? absoluteUrl(attribute(canonicalTag, "href"), pageUrl) : "",
                robots: metaContent(metaTags, "robots"),
                ogTitle: metaContent(metaTags, "og:title"),
                ogDescription: metaContent(metaTags, "og:description"),
                ogType: metaContent(metaTags, "og:type"),
                ogImage: metaContent(metaTags, "og:image"),
                twitterCard: metaContent(metaTags, "twitter:card"),
                viewport: metaContent(metaTags, "viewport"),
                charset: attribute(metaTags.find((tag) => attribute(tag, "charset")) || "", "charset"),
            },
            headings: {
                h1: h1Texts.length,
                h2: tagContents(source, "h2").length,
                h3: tagContents(source, "h3").length,
                h4: tagContents(source, "h4").length,
                h5: tagContents(source, "h5").length,
                h6: tagContents(source, "h6").length,
                h1Texts,
            },
            links: { internal, external, total: internal + external },
            images: { total: imageTags.length, missingAlt: imageTags.filter((tag) => !attribute(tag, "alt")).length },
            wordCount: textFromHtml(source).split(/\s+/).filter(Boolean).length,
            pageSize: Buffer.byteLength(source, "utf8"),
        },
    });
    snapshot.metaData.xRobotsTag = stringValue(xRobotsTag);
    return snapshot;
};
