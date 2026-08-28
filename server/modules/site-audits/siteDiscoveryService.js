const MAX_SITEMAPS = 10;
const MAX_CANDIDATES = 500;
const REQUEST_TIMEOUT_MS = 10_000;

const decodeXml = (value) => value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/gi, "&")
    .trim();

export const normalizeSiteUrl = (value, rootUrl) => {
    const url = new URL(value, rootUrl);
    if (!/^https?:$/.test(url.protocol)) return null;
    url.hash = "";
    url.username = "";
    url.password = "";
    if ((url.protocol === "https:" && url.port === "443") || (url.protocol === "http:" && url.port === "80")) url.port = "";
    return url.toString();
};

export const isSameOrigin = (value, rootUrl) => {
    try {
        return new URL(value).origin === new URL(rootUrl).origin;
    } catch {
        return false;
    }
};

export const extractSitemapUrls = (robotsText, rootUrl) => robotsText
    .split(/\r?\n/)
    .map((line) => line.match(/^\s*sitemap\s*:\s*(.+)$/i)?.[1])
    .filter(Boolean)
    .map((url) => normalizeSiteUrl(url, rootUrl))
    .filter((url) => url && isSameOrigin(url, rootUrl));

const parseRobotsRules = (robotsText) => {
    const groups = [];
    let agents = [];
    let rules = [];
    const flush = () => {
        if (agents.length) groups.push({ agents, rules });
        agents = [];
        rules = [];
    };

    for (const rawLine of robotsText.split(/\r?\n/)) {
        const line = rawLine.replace(/#.*/, "").trim();
        if (!line) continue;
        const match = line.match(/^([^:]+)\s*:\s*(.*)$/);
        if (!match) continue;
        const key = match[1].trim().toLowerCase();
        const value = match[2].trim();
        if (key === "user-agent") {
            if (rules.length) flush();
            agents.push(value.toLowerCase());
        } else if ((key === "allow" || key === "disallow") && agents.length && value) {
            rules.push({ allow: key === "allow", path: value });
        }
    }
    flush();
    return groups;
};

const ruleMatches = (path, rulePath) => {
    const expression = `^${rulePath.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\\\*/g, ".*").replace(/\\\$$/, "$")}`;
    return new RegExp(expression).test(path);
};

export const isAllowedByRobots = (url, robotsText) => {
    const groups = parseRobotsRules(robotsText);
    const rules = groups.filter((group) => group.agents.includes("*")).flatMap((group) => group.rules);
    const pathname = new URL(url).pathname || "/";
    const matches = rules.filter((rule) => ruleMatches(pathname, rule.path));
    if (!matches.length) return true;
    matches.sort((left, right) => right.path.length - left.path.length || Number(right.allow) - Number(left.allow));
    return matches[0].allow;
};

export const parseSitemap = (xml) => {
    const isIndex = /<\s*sitemapindex[\s>]/i.test(xml);
    const urls = [...xml.matchAll(/<\s*loc\s*>([\s\S]*?)<\s*\/\s*loc\s*>/gi)].map((match) => decodeXml(match[1]));
    return { isIndex, urls };
};

export const extractInternalLinks = (html, rootUrl) => [...html.matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"']+)["'][^>]*>/gi)]
    .map((match) => normalizeSiteUrl(match[1], rootUrl))
    .filter((url) => url && isSameOrigin(url, rootUrl));

const fetchText = async (url, fetchImpl) => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
        const response = await fetchImpl(url, {
            signal: controller.signal,
            headers: { "User-Agent": "RankoraSiteAudit/1.0" },
        });
        if (!response.ok) return { ok: false, text: "" };
        return { ok: true, text: await response.text() };
    } catch {
        return { ok: false, text: "" };
    } finally {
        clearTimeout(timeout);
    }
};

export const discoverSitePages = async ({ rootUrl, fetchImpl = fetch, maxPages }) => {
    const candidates = new Map();
    const add = (url, source) => {
        const normalized = normalizeSiteUrl(url, rootUrl);
        if (!normalized || !isSameOrigin(normalized, rootUrl) || candidates.size >= MAX_CANDIDATES) return;
        if (!candidates.has(normalized)) candidates.set(normalized, { url: normalized, source });
    };

    add(rootUrl, "homepage");
    const robotsUrl = new URL("/robots.txt", rootUrl).toString();
    const robotsResponse = await fetchText(robotsUrl, fetchImpl);
    const robotsText = robotsResponse.ok ? robotsResponse.text : "";
    const sitemapQueue = extractSitemapUrls(robotsText, rootUrl);
    if (!sitemapQueue.length) {
        ["/sitemap.xml", "/sitemap_index.xml", "/wp-sitemap.xml"].forEach((path) => sitemapQueue.push(new URL(path, rootUrl).toString()));
    }

    const seenSitemaps = new Set();
    while (sitemapQueue.length && seenSitemaps.size < MAX_SITEMAPS && candidates.size < MAX_CANDIDATES) {
        const sitemapUrl = sitemapQueue.shift();
        if (!sitemapUrl || seenSitemaps.has(sitemapUrl)) continue;
        seenSitemaps.add(sitemapUrl);
        const sitemapResponse = await fetchText(sitemapUrl, fetchImpl);
        if (!sitemapResponse.ok) continue;
        const parsed = parseSitemap(sitemapResponse.text);
        for (const item of parsed.urls) {
            const normalized = normalizeSiteUrl(item, rootUrl);
            if (!normalized || !isSameOrigin(normalized, rootUrl)) continue;
            if (parsed.isIndex) sitemapQueue.push(normalized);
            else add(normalized, "sitemap");
        }
    }

    const homepageResponse = await fetchText(rootUrl, fetchImpl);
    if (homepageResponse.ok) {
        extractInternalLinks(homepageResponse.text, rootUrl).forEach((url) => add(url, "internal_link"));
    }

    const pages = [...candidates.values()];
    const allowed = pages.filter((page) => isAllowedByRobots(page.url, robotsText));
    const excluded = pages.filter((page) => !isAllowedByRobots(page.url, robotsText))
        .map((page) => ({ ...page, exclusionReason: "blocked_by_robots" }));
    const priority = { homepage: 0, sitemap: 1, internal_link: 2, robots: 3 };
    allowed.sort((left, right) => priority[left.source] - priority[right.source]);

    return {
        robotsUrl,
        robotsFound: robotsResponse.ok,
        sitemapUrls: [...seenSitemaps],
        selected: allowed.slice(0, maxPages),
        excluded,
        discovered: pages.length,
    };
};
