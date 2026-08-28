import test from "node:test";
import assert from "node:assert/strict";
import { calculateOpportunityScore } from "../modules/opportunities/opportunityEvaluationService.js";

test("calculates deterministic opportunity score correctly based on impact, confidence and effort", () => {
    // High impact (95), high confidence (90), low effort (25) -> High score
    const highScore = calculateOpportunityScore({ impact: "high", confidence: 90, effort: "low" });
    assert.ok(highScore >= 85 && highScore <= 99, `Expected highScore to be >= 85, got ${highScore}`);

    // Medium impact (65), medium confidence (80), medium effort (55) -> Moderate score
    const medScore = calculateOpportunityScore({ impact: "medium", confidence: 80, effort: "medium" });
    assert.ok(medScore >= 55 && medScore <= 75, `Expected medScore to be 55..75, got ${medScore}`);

    // Low impact (35), low confidence (50), high effort (85) -> Low score
    const lowScore = calculateOpportunityScore({ impact: "low", confidence: 50, effort: "high" });
    assert.ok(lowScore <= 45, `Expected lowScore to be <= 45, got ${lowScore}`);
});
