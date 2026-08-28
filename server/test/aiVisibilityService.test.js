import test from "node:test";
import assert from "node:assert/strict";
import { decryptAiResult, encryptAiResult } from "../services/encryptedResultService.js";
import { normalizeCitations } from "../services/aiProviders/providerContract.js";
import { extractAiMentions } from "../modules/ai-visibility/mentionExtractionService.js";
import { buildPromptTemplates } from "../modules/ai-visibility/promptTemplateService.js";

test("extracts brand and competitor evidence without inferring a ranking", () => {
    const mentions = extractAiMentions({
        text: "1. Rankora es una opción para auditoría SEO. Otra alternativa es Competidor Uno.",
        profile: { brandName: "Ránkora", brandAliases: ["rankora"], competitors: [{ name: "Competidor Uno", aliases: ["comp uno"] }] },
    });
    assert.equal(mentions.length, 2);
    assert.equal(mentions[0].entityType, "brand");
    assert.equal(mentions[0].explicitListPosition, 1);
    assert.match(mentions[1].excerpt, /Competidor Uno/);
});

test("keeps encrypted AI responses private at rest and only accepts valid citations", () => {
    process.env.AI_RESULT_ENCRYPTION_KEY = "test-private-key";
    const encrypted = encryptAiResult({ text: "respuesta", raw: { id: "abc" } });
    assert.deepEqual(JSON.parse(decryptAiResult(encrypted)), { text: "respuesta", raw: { id: "abc" } });
    assert.deepEqual(normalizeCitations(["https://www.example.com/a", "not-a-url"]), [{ url: "https://www.example.com/a", domain: "example.com", title: "", source: "provider" }]);
});

test("generates a deterministic reviewable prompt catalog", () => {
    const prompts = buildPromptTemplates({ category: "software SEO", country: "AR", language: "es", competitors: [{ name: "Acme" }] });
    assert.equal(prompts.length, 10);
    assert.match(prompts[0].text, /software SEO/);
    assert.match(prompts[0].text, /Argentina/);
});
