const test = require("node:test");
const assert = require("node:assert/strict");
const { canTransitionStatus } = require("../src/services/itemStatusService");

test("allows needed items to move to picked", () => {
  assert.equal(canTransitionStatus("needed", "picked"), true);
});

test("allows picked items to move back to needed", () => {
  assert.equal(canTransitionStatus("picked", "needed"), true);
});

test("allows legacy purchased items to move back to needed", () => {
  assert.equal(canTransitionStatus("purchased", "needed"), true);
});

test("rejects invalid item status transitions", () => {
  assert.equal(canTransitionStatus("needed", "purchased"), false);
  assert.equal(canTransitionStatus("picked", "purchased"), false);
  assert.equal(canTransitionStatus("unknown", "needed"), false);
});
