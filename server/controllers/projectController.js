import Project from "../models/Project.js";
import { assertCanCreateProject, PlanLimitError } from "../services/planEnforcementService.js";

const getUserId = (req) => req.user?.id || req.user?._id || req.user;


const toDomain = (value) => {
    if (typeof value !== "string" || !value.trim()) return null;

    try {
        const url = new URL(value.trim().startsWith("http") ? value.trim() : `https://${value.trim()}`);
        return url.hostname.replace(/^www\./i, "").toLowerCase() || null;
    } catch {
        return null;
    }
};

const toWebsite = (value) => {
    if (typeof value !== "string" || !value.trim()) return null;

    try {
        const url = new URL(value.trim().startsWith("http") ? value.trim() : `https://${value.trim()}`);
        if (!/^https?:$/.test(url.protocol)) return null;
        return `${url.protocol}//${url.host}`;
    } catch {
        return null;
    }
};

const normalizeCompetitors = (competitors) => {
    if (!Array.isArray(competitors) || competitors.length > 3) return null;

    const domains = competitors
        .map(toDomain)
        .filter(Boolean);

    return [...new Set(domains)].map((domain) => ({ domain }));
};

export const listProjects = async (req, res) => {
    try {
        const projects = await Project.find({ userId: getUserId(req) }).sort({ createdAt: -1 });
        return res.status(200).json({ success: true, projects });
    } catch (error) {
        console.error("List projects error:", error.message);
        return res.status(500).json({ success: false, message: "No pudimos cargar tus proyectos" });
    }
};

export const createProject = async (req, res) => {
    const { website, name, country = "AR", language = "es", competitors = [] } = req.body;
    const url = toWebsite(website);
    const domain = toDomain(website);
    const normalizedCompetitors = normalizeCompetitors(competitors);

    if (!url || !domain) {
        return res.status(400).json({ success: false, message: "Ingresá un sitio web válido" });
    }
    if (!/^[A-Za-z]{2}$/.test(country) || !/^[A-Za-z-]{2,10}$/.test(language)) {
        return res.status(400).json({ success: false, message: "País o idioma inválido" });
    }
    if (!normalizedCompetitors) {
        return res.status(400).json({ success: false, message: "Podés añadir hasta tres competidores válidos" });
    }

    try {
        await assertCanCreateProject(getUserId(req));

        const project = await Project.create({
            userId: getUserId(req),
            name: typeof name === "string" && name.trim() ? name.trim() : domain,
            url,
            domain,
            country: country.toUpperCase(),
            language: language.toLowerCase(),
            competitors: normalizedCompetitors.filter((competitor) => competitor.domain !== domain),
        });
        return res.status(201).json({ success: true, project });
    } catch (error) {
        if (error instanceof PlanLimitError) {
            return res.status(error.statusCode).json({
                success: false,
                code: error.code,
                message: error.message,
                details: error.details,
            });
        }
        if (error?.code === 11000) {
            return res.status(409).json({ success: false, message: "Ese sitio ya existe en tus proyectos" });
        }
        console.error("Create project error:", error.message);
        return res.status(500).json({ success: false, message: "No pudimos crear el proyecto" });
    }

};
