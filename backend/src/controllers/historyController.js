const pool = require("../config/db");
const { requireListMember } = require("../services/membershipService");

async function listHistory(req, res) {
  const connection = await pool.getConnection();
  try {
    await requireListMember(connection, req.params.listId, req.userId);
    const [history] = await connection.execute(
      `SELECT ph.historyId, ph.itemId, gi.name AS itemName, gi.quantity, gi.category,
              gi.notes, gi.brandPreference, ph.action, ph.timestamp,
              u.userId AS changedBy, u.name AS memberName
       FROM purchase_history ph
       JOIN grocery_items gi ON gi.itemId = ph.itemId
       JOIN users u ON u.userId = ph.changedBy
       WHERE gi.listId = ?
       ORDER BY ph.timestamp DESC
       LIMIT 50`,
      [req.params.listId]
    );

    res.json({ success: true, data: history, message: "History loaded" });
  } finally {
    connection.release();
  }
}

module.exports = { listHistory };
