const normalized = (value = "") => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const unique = (values) => [...new Set(values.map((value) => String(value || "").trim()).filter(Boolean))];

const findEntity = ({ text, entityType, entityName, aliases }) => {
    const sentences = text.split(/(?<=[.!?])\s+|\n+/).filter(Boolean);
    const candidates = unique([entityName, ...aliases]).map(normalized).filter(Boolean);
    const matched = sentences.filter((sentence) => candidates.some((candidate) => normalized(sentence).includes(candidate)));
    if (!matched.length) return null;
    const listPosition = candidates.reduce((position, alias) => {
        const match = text.match(new RegExp(`(?:^|\\n)\\s*(\\d+)\\s*[.)][^\\n]{0,400}${alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "im"));
        return position || (match ? Number(match[1]) : null);
    }, null);
    return { entityType, entityName, count: matched.length, excerpt: matched.slice(0, 2).join(" ").slice(0, 800), explicitListPosition: listPosition };
};

export const extractAiMentions = ({ text, profile }) => {
    const brand = findEntity({ text, entityType: "brand", entityName: profile.brandName, aliases: profile.brandAliases || [] });
    const competitors = (profile.competitors || []).map((competitor) => findEntity({ text, entityType: "competitor", entityName: competitor.name, aliases: competitor.aliases || [] })).filter(Boolean);
    return [brand, ...competitors].filter(Boolean);
};
