const { forbidden, notFound } = require("../utils/errors");

async function requireHouseholdMember(connection, householdId, userId) {
  const [rows] = await connection.execute(
    "SELECT role FROM household_members WHERE householdId = ? AND userId = ?",
    [householdId, userId]
  );

  if (rows.length === 0) {
    throw forbidden("You are not a member of this household");
  }

  return rows[0];
}

async function requireListMember(connection, listId, userId) {
  const [rows] = await connection.execute(
    `SELECT sl.householdId
     FROM shopping_lists sl
     JOIN household_members hm ON hm.householdId = sl.householdId
     WHERE sl.listId = ? AND hm.userId = ?`,
    [listId, userId]
  );

  if (rows.length === 0) {
    throw forbidden("You are not allowed to access this list");
  }

  return rows[0].householdId;
}

async function requireItemMember(connection, itemId, userId) {
  const [rows] = await connection.execute(
    `SELECT gi.*, sl.householdId
     FROM grocery_items gi
     JOIN shopping_lists sl ON sl.listId = gi.listId
     JOIN household_members hm ON hm.householdId = sl.householdId
     WHERE gi.itemId = ? AND hm.userId = ?`,
    [itemId, userId]
  );

  if (rows.length === 0) {
    throw notFound("Item not found");
  }

  return rows[0];
}

module.exports = { requireHouseholdMember, requireListMember, requireItemMember };
