const CATEGORY_MAX_POINTS = {
    seo: 70,
    accessibility: 15,
    performance: 10,
    bestPractices: 5,
};

const emptyCategories = () => ({ seo: 0, performance: 0, accessibility: 0, bestPractices: 0 });

const normalizeComparableUrl = (value) => {
    try {
        const url = new URL(value);
        const pathname = url.pathname.replace(/\/+$/, "") || "/";
        return `${url.hostname.toLowerCase()}${pathname}`;
    } catch {
        return "";
    }
};

const createIssue = ({ code, severity, category, message, evidence, recommendation }) => ({
    code,
    severity,
    category,
    message,
    evidence,
    recommendation,
});

const calculateCategoryScore = (points, category) => Math.round((points[category] / CATEGORY_MAX_POINTS[category]) * 100);

export const evaluateAuditRules = (snapshot = {}) => {
    const points = emptyCategories();
    const issues = [];
    const metaData = snapshot.metaData || {};
    const headings = snapshot.headings || {};
    const images = snapshot.images || {};
    const title = metaData.title || "";
    const description = metaData.description || "";
    const canonicalUrl = metaData.canonicalUrl || "";
    const robots = `${metaData.robots || ""} ${metaData.xRobotsTag || ""}`.trim();
    const finalUrl = snapshot.finalUrl || snapshot.url || "";
    const imageTotal = Number(images.total) || 0;
    const missingAlt = Number(images.missingAlt) || 0;
    const httpStatus = Number(snapshot.httpStatus) || 0;
    const loadTime = Number(snapshot.loadTime) || 0;
    const pageSize = Number(snapshot.pageSize) || 0;

    if (title) {
        points.seo += 15;
        if (title.length < 20 || title.length > 70) {
            issues.push(createIssue({
                code: "title_length",
                severity: "info",
                category: "seo",
                message: "La longitud del título merece una revisión.",
                evidence: `${title.length} caracteres`,
                recommendation: "Usá un título claro y específico de entre 20 y 70 caracteres cuando el contenido lo permita.",
            }));
        }
    } else {
        issues.push(createIssue({
            code: "title_present",
            severity: "warning",
            category: "seo",
            message: "La página no tiene una etiqueta title.",
            evidence: "title ausente",
            recommendation: "Agregá un título único que describa con precisión el contenido de la página.",
        }));
    }

    if (description) {
        points.seo += 15;
        if (description.length < 70 || description.length > 160) {
            issues.push(createIssue({
                code: "description_length",
                severity: "info",
                category: "seo",
                message: "La longitud de la meta description merece una revisión.",
                evidence: `${description.length} caracteres`,
                recommendation: "Escribí una descripción útil y específica de entre 70 y 160 caracteres cuando el contenido lo permita.",
            }));
        }
    } else {
        issues.push(createIssue({
            code: "description_present",
            severity: "warning",
            category: "seo",
            message: "La página no tiene meta description.",
            evidence: "meta description ausente",
            recommendation: "Agregá una meta description única que resuma el valor de la página.",
        }));
    }

    if (canonicalUrl) {
        points.seo += 10;
        if (normalizeComparableUrl(canonicalUrl) === normalizeComparableUrl(finalUrl)) {
            points.seo += 5;
        } else {
            issues.push(createIssue({
                code: "canonical_matches_final_url",
                severity: "warning",
                category: "seo",
                message: "La URL canonical no coincide con la URL final auditada.",
                evidence: `canonical: ${canonicalUrl}; final: ${finalUrl}`,
                recommendation: "Confirmá que la canonical apunte a la versión preferida de esta misma página.",
            }));
        }
    } else {
        issues.push(createIssue({
            code: "canonical_present",
            severity: "warning",
            category: "seo",
            message: "La página no declara una URL canonical.",
            evidence: "canonical ausente",
            recommendation: "Agregá una canonical absoluta hacia la URL preferida de la página.",
        }));
    }

    if (/\bnoindex\b/i.test(robots)) {
        issues.push(createIssue({
            code: "robots_indexable",
            severity: "warning",
            category: "seo",
            message: "La directiva robots contiene noindex.",
            evidence: robots,
            recommendation: "Verificá que excluir esta página de los buscadores sea intencional; de lo contrario, quitá noindex.",
        }));
    } else {
        points.seo += 10;
    }

    if (Number(headings.h1) === 1) {
        points.seo += 15;
    } else {
        const h1Count = Number(headings.h1) || 0;
        issues.push(createIssue({
            code: "single_h1",
            severity: "warning",
            category: "seo",
            message: h1Count === 0 ? "La página no tiene un H1." : "La página tiene más de un H1.",
            evidence: `${h1Count} H1`,
            recommendation: "Usá un único H1 que represente el tema principal de la página.",
        }));
    }

    if (imageTotal === 0 || missingAlt === 0) {
        points.accessibility += 10;
    } else {
        issues.push(createIssue({
            code: "images_have_alt",
            severity: "warning",
            category: "accessibility",
            message: "Hay imágenes sin texto alternativo.",
            evidence: `${missingAlt} de ${imageTotal} imágenes sin alt`,
            recommendation: "Agregá texto alternativo descriptivo a cada imagen informativa.",
        }));
    }

    if (metaData.viewport) {
        points.accessibility += 5;
    } else {
        issues.push(createIssue({
            code: "viewport_present",
            severity: "warning",
            category: "accessibility",
            message: "La página no declara meta viewport.",
            evidence: "viewport ausente",
            recommendation: "Agregá una etiqueta viewport para que el contenido se adapte correctamente a dispositivos móviles.",
        }));
    }

    if (loadTime > 0 && loadTime <= 3000) {
        points.performance += 6;
    } else if (loadTime > 6000) {
        issues.push(createIssue({
            code: "observed_load_time",
            severity: "warning",
            category: "performance",
            message: "La carga observada superó los 6 segundos.",
            evidence: `${loadTime} ms observados`,
            recommendation: "Reducí recursos bloqueantes y verificá la entrega con PageSpeed antes de priorizar cambios.",
        }));
    } else {
        issues.push(createIssue({
            code: "observed_load_time",
            severity: "info",
            category: "performance",
            message: loadTime > 0 ? "La carga observada superó los 3 segundos." : "No hubo una medición de carga disponible.",
            evidence: loadTime > 0 ? `${loadTime} ms observados` : "sin dato",
            recommendation: "Usá PageSpeed o CrUX para validar el rendimiento con métricas de usuarios reales.",
        }));
    }

    if (pageSize > 0 && pageSize <= 500 * 1024) {
        points.performance += 4;
    } else if (pageSize > 1024 * 1024) {
        issues.push(createIssue({
            code: "rendered_document_size",
            severity: "warning",
            category: "performance",
            message: "El documento renderizado supera 1 MB.",
            evidence: `${Math.round(pageSize / 1024)} KB renderizados`,
            recommendation: "Revisá el HTML renderizado y reducilo antes de asumir un problema de transferencia de red.",
        }));
    } else {
        issues.push(createIssue({
            code: "rendered_document_size",
            severity: "info",
            category: "performance",
            message: pageSize > 0 ? "El documento renderizado supera 500 KB." : "No hubo un tamaño de documento disponible.",
            evidence: pageSize > 0 ? `${Math.round(pageSize / 1024)} KB renderizados` : "sin dato",
            recommendation: "Mantené el DOM renderizado acotado y validá el peso de transferencia con PageSpeed.",
        }));
    }

    if (httpStatus >= 200 && httpStatus < 300) {
        points.bestPractices += 3;
    } else {
        issues.push(createIssue({
            code: "http_success",
            severity: httpStatus >= 400 ? "critical" : "warning",
            category: "bestPractices",
            message: httpStatus ? "La página no devolvió una respuesta HTTP 2xx." : "No se pudo obtener un estado HTTP.",
            evidence: httpStatus ? `HTTP ${httpStatus}` : "sin dato",
            recommendation: "Verificá que la URL final responda correctamente antes de optimizar otras señales SEO.",
        }));
    }

    if (finalUrl.startsWith("https://")) {
        points.bestPractices += 1;
    } else {
        issues.push(createIssue({
            code: "https_final_url",
            severity: "warning",
            category: "bestPractices",
            message: "La URL final no utiliza HTTPS.",
            evidence: finalUrl || "sin URL final",
            recommendation: "Serví la página mediante HTTPS y redireccioná de HTTP a HTTPS.",
        }));
    }

    if (/html/i.test(snapshot.contentType || "")) {
        points.bestPractices += 1;
    } else {
        issues.push(createIssue({
            code: "html_content_type",
            severity: "info",
            category: "bestPractices",
            message: "El Content-Type de la respuesta no indica HTML.",
            evidence: snapshot.contentType || "sin dato",
            recommendation: "Confirmá que esta URL publique una página HTML indexable y no un recurso diferente.",
        }));
    }

    const categories = {
        seo: calculateCategoryScore(points, "seo"),
        performance: calculateCategoryScore(points, "performance"),
        accessibility: calculateCategoryScore(points, "accessibility"),
        bestPractices: calculateCategoryScore(points, "bestPractices"),
    };
    const overallScore = Math.round(
        categories.seo * 0.7
        + categories.accessibility * 0.15
        + categories.performance * 0.1
        + categories.bestPractices * 0.05,
    );
    const issueSummary = issues.reduce((summary, issue) => {
        summary[issue.severity] += 1;
        return summary;
    }, { critical: 0, warning: 0, info: 0 });

    return { overallScore, categories, issues, issueSummary };
};
