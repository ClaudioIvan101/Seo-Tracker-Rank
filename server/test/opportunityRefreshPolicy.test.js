import assert from "node:assert/strict";
import test from "node:test";
import { shouldRefreshOpportunitiesForJob } from "../modules/opportunities/opportunityRefreshPolicy.js";

test("refreshes opportunities only after jobs that persist ranking or Search Console evidence", () => {
    assert.equal(shouldRefreshOpportunitiesForJob("rank_check"), true);
    assert.equal(shouldRefreshOpportunitiesForJob("gsc_sync"), true);
    assert.equal(shouldRefreshOpportunitiesForJob("page_audit"), false);
    assert.equal(shouldRefreshOpportunitiesForJob("ai_visibility_run"), false);
});
