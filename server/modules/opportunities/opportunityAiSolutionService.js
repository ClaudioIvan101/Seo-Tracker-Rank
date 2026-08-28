import { GoogleGenAI, Type } from "@google/genai";
import Opportunity from "../../models/Opportunity.js";

const aiSolutionSchema = {
    type: Type.OBJECT,
    properties: {
        suggestedTitle: { type: Type.STRING },
        suggestedMetaDescription: { type: Type.STRING },
        suggestedH1: { type: Type.STRING },
        suggestedHeadings: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
        },
        suggestedFaq: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    question: { type: Type.STRING },
                    answer: { type: Type.STRING },
                },
                required: ["question", "answer"],
            },
        },
        contentBrief: { type: Type.STRING },
        actionPlan: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
        },
    },
    required: [
        "suggestedTitle",
        "suggestedMetaDescription",
        "suggestedH1",
        "suggestedHeadings",
        "suggestedFaq",
        "contentBrief",
        "actionPlan",
    ],
};

export const generateOpportunitySolution = async ({ userId, opportunityId }) => {
    const opportunity = await Opportunity.findOne({ _id: opportunityId, userId });
    if (!opportunity) {
        const error = new Error("Oportunidad no encontrada.");
        error.statusCode = 404;
        error.code = "OPPORTUNITY_NOT_FOUND";
        throw error;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        // Fallback determinista si no hay clave de Gemini configurada
        const fallbackSolution = {
            suggestedTitle: `${opportunity.targetQuery || opportunity.title} | Guía y Solución`,
            suggestedMetaDescription: `Descubre cómo optimizar ${opportunity.targetQuery || "tu presencia digital"}. Acciones paso a paso basadas en datos reales.`,
            suggestedH1: `Optimización Estratégica: ${opportunity.targetQuery || opportunity.title}`,
            suggestedHeadings: [
                "¿Por qué es importante optimizar esta sección?",
                "Comparativa de características clave",
                "Preguntas frecuentes sobre la solución",
            ],
            suggestedFaq: [
                {
                    question: `¿Cómo mejorar el posicionamiento para ${opportunity.targetQuery || "este tema"}?`,
                    answer: "Implementando contenidos estructurados, optimizando las etiquetas meta y fortaleciendo los enlaces internos hacia la página principal.",
                },
            ],
            contentBrief: `Esta oportunidad busca resolver: ${opportunity.description}. La estrategia se enfoca en capturar la intención de búsqueda y mejorar el CTR en Google y motores de IA.`,
            actionPlan: opportunity.recommendedActions.length ? opportunity.recommendedActions : [
                "Actualizar title y meta description",
                "Agregar encabezados H2 y sección FAQ",
                "Monitorear cambios de ranking en los próximos 14 días",
            ],
            generatedAt: new Date(),
        };

        opportunity.aiSolution = fallbackSolution;
        if (opportunity.status === "open") opportunity.status = "in_progress";
        await opportunity.save();
        return opportunity;
    }

    const ai = new GoogleGenAI({ apiKey });
    const evidenceSummary = opportunity.evidence
        .map((ev) => `- [${ev.sourceType}] ${ev.metric}`)
        .join("\n");

    const prompt = `Eres un estratega experto en SEO y GEO (Generative Engine Optimization).
Genera una solución técnica y de contenido concreta para resolver la siguiente oportunidad detectada para un sitio web:

Título de Oportunidad: "${opportunity.title}"
Categoría: ${opportunity.category}
Problema: ${opportunity.description}
Elemento Afectado / Query / URL: ${opportunity.targetQuery || opportunity.targetUrl || "General"}
Competidor Relevante: ${opportunity.competitorName || "N/A"}

EVIDENCIA RECOPILADA:
${evidenceSummary || "Sin métricas adicionales registradas"}

Requisitos:
1. suggestedTitle: Título SEO optimizado de 50 a 60 caracteres.
2. suggestedMetaDescription: Meta descripción atractiva de 140 a 160 caracteres con llamada a la acción.
3. suggestedH1: Encabezado H1 claro y orientado a la intención de búsqueda.
4. suggestedHeadings: 3 a 5 subtítulos H2/H3 relevantes para estructurar la página.
5. suggestedFaq: 2 a 4 preguntas y respuestas concisas para añadir a la sección FAQ.
6. contentBrief: Resumen de 2 a 3 párrafos explicando los argumentos diferenciadores.
7. actionPlan: 3 a 5 pasos prácticos de implementación.
Responde únicamente en formato JSON conforme al esquema.`;

    const model = process.env.GEMINI_GEO_MODEL || "gemini-2.5-flash";
    const response = await ai.models.generateContent({
        model,
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: {
            responseMimeType: "application/json",
            responseSchema: aiSolutionSchema,
            temperature: 0.3,
        },
    });

    const rawText = typeof response.text === "function" ? response.text() : response.text;
    const parsed = JSON.parse(rawText || "{}");

    opportunity.aiSolution = {
        ...parsed,
        generatedAt: new Date(),
    };
    if (opportunity.status === "open") {
        opportunity.status = "in_progress";
    }
    await opportunity.save();

    return opportunity;
};
