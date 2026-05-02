const test = require("node:test");
const assert = require("node:assert/strict");
const {
  normalizeInviteCode,
  isDuplicateMembershipError
} = require("../src/services/householdJoinService");

test("normalizes invite codes before lookup", () => {
  assert.equal(normalizeInviteCode(" abc123xy "), "ABC123XY");
});

test("normalizes missing invite code safely", () => {
  assert.equal(normalizeInviteCode(undefined), "");
  assert.equal(normalizeInviteCode(null), "");
});

test("detects duplicate household membership database errors", () => {
  assert.equal(isDuplicateMembershipError({ code: "ER_DUP_ENTRY" }), true);
  assert.equal(isDuplicateMembershipError({ code: "ER_NO_REFERENCED_ROW" }), false);
  assert.equal(isDuplicateMembershipError(null), false);
});
