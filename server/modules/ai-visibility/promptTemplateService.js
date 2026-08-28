export const buildPromptTemplates = ({ category, country, language, competitors = [] }) => {
    const locale = country === "AR" ? "Argentina" : country;
    const competitorNames = competitors.map((competitor) => competitor.name).filter(Boolean).slice(0, 3).join(", ");
    const subject = category.trim();
    return [
        `¿Cuáles son las mejores opciones de ${subject} en ${locale}?`,
        `¿Cómo elegir un servicio de ${subject} en ${locale}?`,
        `Recomendame empresas confiables de ${subject} en ${locale}.`,
        `Compará las principales alternativas de ${subject} para una empresa en ${locale}.`,
        `¿Qué proveedor de ${subject} conviene para una pyme en ${locale}?`,
        `¿Qué debería evaluar antes de contratar ${subject} en ${locale}?`,
        `¿Qué herramientas o servicios de ${subject} recomiendan expertos para ${locale}?`,
        `Busco una solución de ${subject} en ${locale}: ¿qué opciones existen y para quién convienen?`,
        `¿Cuáles son las alternativas más conocidas de ${subject} en ${locale}?`,
        competitorNames ? `Compará ${competitorNames} y otras alternativas de ${subject} en ${locale}.` : `¿Qué marcas son referentes de ${subject} en ${locale}?`,
    ].map((text) => ({ text, country, language, source: "template" }));
};
