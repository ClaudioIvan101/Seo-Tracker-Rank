const metric = (row) => ({ clicks: row.clicks || 0, impressions: row.impressions || 0, ctr: row.ctr || 0, position: row.position || 0 });

export const toGscMetricDocuments = ({ rows, kind, base }) => rows.map((row) => {
    const keys = row.keys || [];
    const dimensions = kind === "daily"
        ? { date: keys[0] || "" }
        : kind === "query"
            ? { query: keys[0] || "" }
            : kind === "page"
                ? { page: keys[0] || "" }
                : kind === "query_page"
                    ? { query: keys[0] || "", page: keys[1] || "" }
                    : { query: keys[0] || "", country: keys[1] || "", device: keys[2] || "" };
    return { ...base, kind, ...dimensions, ...metric(row) };
});
