import test from "node:test";
import assert from "node:assert/strict";

test("calculates share of mentions and comparison metrics accurately", () => {
    const youMentions = 4;
    const compAMentions = 6;
    const compBMentions = 2;
    const total = youMentions + compAMentions + compBMentions; // 12

    const youShare = Math.round((youMentions / total) * 100); // 33%
    const compAShare = Math.round((compAMentions / total) * 100); // 50%
    const compBShare = Math.round((compBMentions / total) * 100); // 17%

    assert.equal(youShare, 33);
    assert.equal(compAShare, 50);
    assert.equal(compBShare, 17);
});
