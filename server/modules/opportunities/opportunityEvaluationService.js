import crypto from "node:crypto";
import Opportunity from "../../models/Opportunity.js";
import PageAudit from "../../models/PageAudit.js";
import CrawlPage from "../../models/CrawlPage.js";
import SiteAuditRun from "../../models/SiteAuditRun.js";
import GscMetric from "../../models/GscMetric.js";
import Keyword from "../../models/Keyword.js";
import RankingSnapshot from "../../models/RankingSnapshot.js";
import Project from "../../models/Project.js";
import AiVisibilityProfile from "../../models/AiVisibilityProfile.js";
import AiVisibilityRun from "../../models/AiVisibilityRun.js";
import AiProviderResult from "../../models/AiProviderResult.js";
import AiMention from "../../models/AiMention.js";
import AiCitation from "../../models/AiCitation.js";

export const calculateOpportunityScore = ({ impact = "medium", confidence = 80, effort = "medium" }) => {
    const impactWeights = { high: 95, medium: 65, low: 35 };
    const effortWeights = { low: 25, medium: 55, high: 85 };

    const impactWeight = impactWeights[impact] || 65;
    const effortWeight = effortWeights[effort] || 55;
    const conf = Math.min(100, Math.max(0, Number(confidence) || 80));

    const raw = impactWeight * 0.45 + conf * 0.35 + (100 - effortWeight) * 0.20;
    return Math.min(99, Math.max(10, Math.round(raw)));
};

const createOpportunityHash = ({ projectId, type, targetKey }) =>
    crypto.createHash("sha256").update(`${projectId}:${type}:${String(targetKey || "").trim().toLowerCase()}`).digest("hex");

export const evaluateOpportunitiesForProject = async ({ userId, projectId }) => {
    console.log(`[OpportunityEvaluation] Starting evaluation for projectId: ${projectId}, userId: ${userId}`);
    const opportunitiesToUpsert = [];

    const project = await Project.findOne({ _id: projectId, userId });
    const domain = project?.domain || project?.url || "tu sitio";

    // 1. Regla Técnica: Issues críticos de auditoría de sitio
    try {
        const latestSiteAudit = await SiteAuditRun.findOne({ projectId, userId }).sort({ createdAt: -1 });
        if (latestSiteAudit) {
            const criticalPages = await CrawlPage.find({
                siteAuditRunId: latestSiteAudit._id,
                status: "completed",
                $or: [{ statusCode: { $gte: 400 } }, { indexable: false }],
            }).limit(3);

            for (const page of criticalPages) {
                const isHttpError = page.statusCode >= 400;
                const title = isHttpError
                    ? `Error HTTP ${page.statusCode} en ${page.path || page.url}`
                    : `Página no indexable detectada: ${page.path || page.url}`;
                const description = isHttpError
                    ? `La página devuelve un código de error ${page.statusCode}, lo que impide su indexación y perjudica el rastreo del sitio.`
                    : `La página está bloqueada por directivas robots o etiquetas noindex. Si es una página relevante, debe ser indexable.`;

                const impact = "high";
                const effort = "low";
                const confidence = 95;
                const score = calculateOpportunityScore({ impact, confidence, effort });

                opportunitiesToUpsert.push({
                    userId,
                    projectId,
                    type: "technical_issue",
                    category: "technical",
                    title,
                    description,
                    priority: "critical",
                    impact,
                    confidence,
                    effort,
                    score,
                    targetUrl: page.url,
                    evidence: [
                        {
                            sourceType: "page_audit",
                            sourceId: page._id,
                            metric: `HTTP ${page.statusCode} · Indexable: ${page.indexable ? "Sí" : "No"}`,
                            details: { url: page.url, statusCode: page.statusCode, indexable: page.indexable },
                            capturedAt: page.createdAt || new Date(),
                        },
                    ],
                    recommendedActions: [
                        "Verificar si la URL debe redirigir mediante código 301 a una página válida",
                        "Asegurar que las directivas robots.txt y meta robots permitan el rastreo",
                        "Actualizar enlaces internos que apunten a esta URL rota",
                    ],
                    idempotencyKey: createOpportunityHash({ projectId, type: "technical_issue", targetKey: page.url }),
                });
            }
        }
    } catch (techErr) {
        console.error("[OpportunityEvaluation] Error checking technical issues:", techErr.message);
    }

    // 2. Regla Google Search Console: Alto volumen de impresiones y bajo CTR
    try {
        const gscMetrics = await GscMetric.find({ projectId, userId, metricType: "query" })
            .sort({ impressions: -1 })
            .limit(20);

        for (const metric of gscMetrics) {
            const impressions = metric.impressions || 0;
            const position = metric.position || 0;
            const ctr = metric.ctr || 0;

            if (impressions >= 30 && position >= 6 && position <= 25 && ctr <= 0.03) {
                const impact = "high";
                const effort = "medium";
                const confidence = 90;
                const score = calculateOpportunityScore({ impact, confidence, effort });

                opportunitiesToUpsert.push({
                    userId,
                    projectId,
                    type: "gsc_high_impressions_low_ctr",
                    category: "seo",
                    title: `Alto potencial de clics para "${metric.key}" (#${Math.round(position)} en Google)`,
                    description: `Tu sitio recibe ${impressions.toLocaleString()} impresiones para "${metric.key}" pero solo obtiene un CTR de ${(ctr * 100).toFixed(1)}% al estar en posición media #${position.toFixed(1)}. Mejorar el snippet puede duplicar tus visitas.`,
                    priority: "high",
                    impact,
                    confidence,
                    effort,
                    score,
                    targetQuery: metric.key,
                    evidence: [
                        {
                            sourceType: "search_console",
                            sourceId: metric._id,
                            metric: `${impressions} impresiones · Posición #${position.toFixed(1)} · CTR ${(ctr * 100).toFixed(1)}%`,
                            details: { query: metric.key, impressions, clicks: metric.clicks, position, ctr },
                            capturedAt: metric.capturedAt || new Date(),
                        },
                    ],
                    recommendedActions: [
                        "Reescribir el Title y Meta Description para incluir la keyword exacta e incitar al clic",
                        "Añadir respuestas directas y preguntas frecuentes (FAQ) en la página posicionada",
                        "Reforzar el contenido principal para escalar al Top 3",
                    ],
                    idempotencyKey: createOpportunityHash({ projectId, type: "gsc_high_impressions_low_ctr", targetKey: metric.key }),
                });
            }
        }
    } catch (gscErr) {
        console.error("[OpportunityEvaluation] Error checking GSC metrics:", gscErr.message);
    }

    // 3. Regla Keywords: Oportunidad de rank tracking (fuera de Top 10)
    try {
        const keywords = await Keyword.find({ projectId, userId, active: true }).limit(10);
        for (const kw of keywords) {
            const kwPhrase = kw.phrase || "keyword estratégica";
            const snapshot = await RankingSnapshot.findOne({ keywordId: kw._id }).sort({ capturedAt: -1 });
            const position = snapshot?.position || null;

            if (!position || position > 10) {
                const impact = "high";
                const effort = "medium";
                const confidence = 85;
                const score = calculateOpportunityScore({ impact, confidence, effort });

                opportunitiesToUpsert.push({
                    userId,
                    projectId,
                    type: "keyword_competitor_gap",
                    category: "seo",
                    title: `Escalar posiciones en Google para "${kwPhrase}" (actualmente #${position || "fuera de Top 20"})`,
                    description: `Tu página está en posición #${position || "fuera del top 20"} para la keyword estratégica "${kwPhrase}". Optimizar el contenido y la intención de búsqueda te permitirá competir por la primera página.`,
                    priority: "medium",
                    impact,
                    confidence,
                    effort,
                    score,
                    targetQuery: kwPhrase,
                    evidence: [
                        {
                            sourceType: "ranking",
                            sourceId: snapshot?._id || kw._id,
                            metric: `Posición Google: #${position || ">20"} · Dispositivo: ${snapshot?.searchSettings?.device || "desktop"}`,
                            details: { query: kwPhrase, position, location: snapshot?.searchSettings?.locationName },
                            capturedAt: snapshot?.capturedAt || new Date(),
                        },
                    ],
                    recommendedActions: [
                        `Crear una sección dedicada a "${kwPhrase}" con títulos H2/H3 relevantes`,
                        "Añadir enlaces internos desde las páginas con mayor autoridad de tu sitio",
                        "Optimizar la velocidad de carga de la landing page correspondiente",
                    ],
                    idempotencyKey: createOpportunityHash({ projectId, type: "keyword_competitor_gap", targetKey: kwPhrase }),
                });
            }
        }
    } catch (kwErr) {
        console.error("[OpportunityEvaluation] Error checking keywords:", kwErr.message);
    }

    // 4. Regla GEO IA: Prompts donde competidores aparecen y tu marca no
    try {
        const profile = await AiVisibilityProfile.findOne({ projectId, userId });
        const latestRun = await AiVisibilityRun.findOne({ projectId, userId, status: { $in: ["completed", "partial"] } }).sort({ createdAt: -1 });

        if (latestRun) {
            const results = await AiProviderResult.find({ runId: latestRun._id, status: "completed" }).populate("promptId", "text").limit(15);
            for (const res of results) {
                const [brandMentions, competitorMentions, citations] = await Promise.all([
                    AiMention.find({ providerResultId: res._id, entityType: "brand" }),
                    AiMention.find({ providerResultId: res._id, entityType: "competitor" }),
                    AiCitation.find({ providerResultId: res._id }),
                ]);

                if (competitorMentions.length > 0 && brandMentions.length === 0) {
                    const competitorName = competitorMentions[0].entityName;
                    const promptText = res.promptId?.text || "Consulta de IA";
                    const impact = "high";
                    const effort = "medium";
                    const confidence = 85;
                    const score = calculateOpportunityScore({ impact, confidence, effort });

                    opportunitiesToUpsert.push({
                        userId,
                        projectId,
                        type: "ai_prompt_competitor_gap",
                        category: "ai_search",
                        title: `Brecha en IA: "${competitorName}" aparece para "${promptText}" y tu marca no`,
                        description: `En las respuestas generadas por ${res.provider}, el competidor "${competitorName}" es citado o recomendado, mientras que tu marca permanece invisible para este prompt clave.`,
                        priority: "high",
                        impact,
                        confidence,
                        effort,
                        score,
                        targetQuery: promptText,
                        competitorName,
                        evidence: [
                            {
                                sourceType: "ai_visibility",
                                sourceId: res._id,
                                metric: `Motor: ${res.provider} · Competidor detectado: ${competitorName}`,
                                details: { prompt: promptText, competitor: competitorName, excerpt: competitorMentions[0].excerpt },
                                capturedAt: res.capturedAt || new Date(),
                            },
                        ],
                        recommendedActions: [
                            `Añadir contenido comparativo directo que mencione ventajas frente a ${competitorName}`,
                            "Publicar casos de uso específicos y tablas de características en tu sitio",
                            "Conseguir presencia en las fuentes que cita el motor de búsqueda con IA",
                        ],
                        idempotencyKey: createOpportunityHash({ projectId, type: "ai_prompt_competitor_gap", targetKey: `${res.provider}:${promptText}` }),
                    });
                }

                // 5. Regla Citas GEO: Fuentes externas influyentes
                for (const citation of citations) {
                    const brandAliases = profile?.brandAliases || [];
                    if (citation.domain && !brandAliases.includes(citation.domain)) {
                        const impact = "medium";
                        const effort = "high";
                        const confidence = 75;
                        const score = calculateOpportunityScore({ impact, confidence, effort });

                        opportunitiesToUpsert.push({
                            userId,
                            projectId,
                            type: "source_citation_gap",
                            category: "competitors",
                            title: `Fuente influyente en IA: "${citation.domain}" es citada por los motores de búsqueda`,
                            description: `El dominio "${citation.domain}" es utilizado como referencia en las respuestas generadas por IA. Obtener visibilidad o presencia en este portal impulsará tus menciones de marca.`,
                            priority: "medium",
                            impact,
                            confidence,
                            effort,
                            score,
                            targetUrl: citation.url,
                            evidence: [
                                {
                                    sourceType: "citation",
                                    sourceId: citation._id,
                                    metric: `Fuente citada en IA: ${citation.domain}`,
                                    details: { url: citation.url, domain: citation.domain, title: citation.title },
                                    capturedAt: citation.createdAt || new Date(),
                                },
                            ],
                            recommendedActions: [
                                `Reclamar o crear perfil de empresa en ${citation.domain}`,
                                "Publicar artículos invitados, reseñas o conseguir enlaces desde este dominio",
                            ],
                            idempotencyKey: createOpportunityHash({ projectId, type: "source_citation_gap", targetKey: citation.domain }),
                        });
                    }
                }
            }
        }
    } catch (aiErr) {
        console.error("[OpportunityEvaluation] Error checking AI visibility:", aiErr.message);
    }

    // 6. Si no se generaron oportunidades aún (sitio recién creado), crear recomendaciones iniciales estratégicas
    if (opportunitiesToUpsert.length === 0) {
        const starterScore = calculateOpportunityScore({ impact: "high", confidence: 90, effort: "low" });
        opportunitiesToUpsert.push({
            userId,
            projectId,
            type: "technical_issue",
            category: "technical",
            title: `Optimizar etiquetas meta principales y estructura de encabezados en ${domain}`,
            description: `Asegurar que la página principal de ${domain} tenga un Title único con la keyword primaria, una Meta Description con propuesta de valor clara y un único encabezado H1.`,
            priority: "high",
            impact: "high",
            confidence: 90,
            effort: "low",
            score: starterScore,
            targetUrl: project?.url || domain,
            evidence: [
                {
                    sourceType: "page_audit",
                    sourceId: null,
                    metric: "Recomendación estratégica inicial para nuevo proyecto",
                    details: { domain },
                    capturedAt: new Date(),
                },
            ],
            recommendedActions: [
                "Revisar que el Title contenga entre 50 y 60 caracteres",
                "Escribir una Meta Description atractiva orientada a clics",
                "Comprobar la jerarquía de títulos H1 -> H2 -> H3",
            ],
            idempotencyKey: createOpportunityHash({ projectId, type: "technical_issue", targetKey: "initial_setup" }),
        });
    }

    console.log(`[OpportunityEvaluation] Upserting ${opportunitiesToUpsert.length} opportunities...`);

    // Persistir o actualizar oportunidades en base de datos
    for (const opp of opportunitiesToUpsert) {
        await Opportunity.findOneAndUpdate(
            { projectId: opp.projectId, idempotencyKey: opp.idempotencyKey },
            {
                $setOnInsert: {
                    userId: opp.userId,
                    projectId: opp.projectId,
                    type: opp.type,
                    category: opp.category,
                    title: opp.title,
                    description: opp.description,
                    status: "open",
                    priority: opp.priority,
                    impact: opp.impact,
                    confidence: opp.confidence,
                    effort: opp.effort,
                    score: opp.score,
                    targetUrl: opp.targetUrl,
                    targetQuery: opp.targetQuery,
                    competitorName: opp.competitorName,
                    evidence: opp.evidence,
                    recommendedActions: opp.recommendedActions,
                    idempotencyKey: opp.idempotencyKey,
                },
                $set: {
                    score: opp.score,
                    evidence: opp.evidence,
                },
            },
            { upsert: true, returnDocument: "after" },
        );
    }

    const finalOpportunities = await Opportunity.find({ projectId, userId }).sort({ score: -1, createdAt: -1 });
    console.log(`[OpportunityEvaluation] Evaluation complete. Returning ${finalOpportunities.length} opportunities.`);
    return finalOpportunities;
};
