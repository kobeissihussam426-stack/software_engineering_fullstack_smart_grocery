const { id } = require("../utils/ids");

async function write(connection, itemId, action, changedBy) {
  await connection.execute(
    "INSERT INTO purchase_history (historyId, itemId, action, changedBy) VALUES (?, ?, ?, ?)",
    [id(), itemId, action, changedBy]
  );
}

module.exports = { write };
