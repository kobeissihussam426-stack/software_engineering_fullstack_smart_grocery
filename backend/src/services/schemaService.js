const pool = require("../config/db");

async function addColumnIfMissing(connection, columnName, definition) {
  const [rows] = await connection.query(`SHOW COLUMNS FROM grocery_items LIKE '${columnName}'`);
  if (rows.length === 0) {
    await connection.execute(`ALTER TABLE grocery_items ADD COLUMN ${definition}`);
  }
}

async function ensureRecurringItemColumns() {
  const connection = await pool.getConnection();
  try {
    await addColumnIfMissing(
      connection,
      "repeatInterval",
      "repeatInterval ENUM('none','weekly','monthly') DEFAULT 'none' AFTER repeatInFutureLists"
    );
    await addColumnIfMissing(
      connection,
      "recurrenceSeriesId",
      "recurrenceSeriesId CHAR(36) NULL AFTER repeatInterval"
    );
    await addColumnIfMissing(
      connection,
      "nextRepeatAt",
      "nextRepeatAt DATETIME NULL AFTER recurrenceSeriesId"
    );

    await connection.execute(
      `UPDATE grocery_items
       SET repeatInterval = CASE WHEN repeatInFutureLists = TRUE THEN 'weekly' ELSE 'none' END
       WHERE repeatInterval IS NULL`
    );
    await connection.execute(
      `UPDATE grocery_items
       SET recurrenceSeriesId = itemId
       WHERE repeatInterval IN ('weekly', 'monthly') AND recurrenceSeriesId IS NULL`
    );
  } finally {
    connection.release();
  }
}

module.exports = { ensureRecurringItemColumns };
