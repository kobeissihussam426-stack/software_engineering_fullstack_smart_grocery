const test = require("node:test");
const assert = require("node:assert/strict");
const historyService = require("../src/services/historyService");

test("writes purchase history with item, action, and user", async () => {
  const calls = [];
  const connection = {
    async execute(sql, values) {
      calls.push({ sql, values });
    }
  };

  await historyService.write(connection, "item-1", "picked", "user-1");

  assert.equal(calls.length, 1);
  assert.match(calls[0].sql, /INSERT INTO purchase_history/);
  assert.equal(calls[0].values.length, 4);
  assert.equal(calls[0].values[1], "item-1");
  assert.equal(calls[0].values[2], "picked");
  assert.equal(calls[0].values[3], "user-1");
});
