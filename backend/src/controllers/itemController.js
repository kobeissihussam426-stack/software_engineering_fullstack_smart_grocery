const pool = require("../config/db");
const { id } = require("../utils/ids");
const { badRequest, notFound } = require("../utils/errors");
const historyService = require("../services/historyService");
const { emitListUpdated } = require("../services/socketEvents");
const { requireListMember, requireItemMember } = require("../services/membershipService");
const { canTransitionStatus } = require("../services/itemStatusService");
const {
  normalizeRepeatInterval,
  isRecurring,
  materializeDueRecurringItems
} = require("../services/recurrenceService");

const categoryOrderSql = `
  CASE category
    WHEN 'Produce' THEN 1
    WHEN 'Dairy' THEN 2
    WHEN 'Bakery' THEN 3
    WHEN 'Cleaning' THEN 4
    WHEN 'Other' THEN 5
    ELSE 6
  END
`;

async function touchList(connection, listId) {
  await connection.execute("UPDATE shopping_lists SET lastUpdated = NOW() WHERE listId = ?", [listId]);
}

async function getItem(connection, itemId) {
  const [rows] = await connection.execute("SELECT * FROM grocery_items WHERE itemId = ?", [itemId]);
  if (rows.length === 0) {
    throw notFound("Item not found");
  }
  return rows[0];
}

function normalizeQuantity(body) {
  if (Object.prototype.hasOwnProperty.call(body, "quantityAmount")) {
    const amount = String(body.quantityAmount || "").trim();
    const unit = String(body.quantityUnit || "").trim();
    body.quantity = amount ? [amount, unit].filter(Boolean).join(" ") : null;
  }
}

function normalizeEditableValue(value) {
  return value === "" || value === undefined ? null : value;
}

async function listItems(req, res) {
  const { status, category, q } = req.query;
  const values = [req.params.listId];
  const conditions = ["listId = ?", "deletedAt IS NULL"];

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const householdId = await requireListMember(connection, req.params.listId, req.userId);
    await materializeDueRecurringItems(connection, req.params.listId, householdId, req.userId);

    if (status) {
      conditions.push("status = ?");
      values.push(status);
    }
    if (category) {
      conditions.push("category = ?");
      values.push(category);
    }
    if (q) {
      conditions.push("name LIKE ?");
      values.push(`%${q}%`);
    }

    const [items] = await connection.execute(
      `SELECT *
       FROM grocery_items
       WHERE ${conditions.join(" AND ")}
       ORDER BY ${categoryOrderSql}, status = 'purchased' ASC, name ASC`,
      values
    );

    await connection.commit();
    res.json({ success: true, data: items, message: "Items loaded" });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function listRemovedItems(req, res) {
  const connection = await pool.getConnection();
  try {
    await requireListMember(connection, req.params.listId, req.userId);
    const [items] = await connection.execute(
      `SELECT *
       FROM grocery_items
       WHERE listId = ? AND deletedAt IS NOT NULL
       ORDER BY deletedAt DESC, name ASC`,
      [req.params.listId]
    );

    res.json({ success: true, data: items, message: "Removed items loaded" });
  } finally {
    connection.release();
  }
}

async function createItem(req, res) {
  normalizeQuantity(req.body);
  const itemId = id();
  const repeatInterval = normalizeRepeatInterval(req.body);
  const connection = await pool.getConnection();
  let householdId;
  let item;

  try {
    await connection.beginTransaction();
    householdId = await requireListMember(connection, req.params.listId, req.userId);
    await connection.execute(
      `INSERT INTO grocery_items
       (itemId, listId, name, quantity, category, notes, brandPreference,
        repeatInFutureLists, repeatInterval, recurrenceSeriesId, nextRepeatAt, addedBy)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?)`,
      [
        itemId,
        req.params.listId,
        req.body.name.trim(),
        req.body.quantity || null,
        req.body.category || null,
        req.body.notes || null,
        req.body.brandPreference || null,
        isRecurring(repeatInterval),
        repeatInterval,
        isRecurring(repeatInterval) ? itemId : null,
        req.userId
      ]
    );
    await historyService.write(connection, itemId, "added", req.userId);
    await touchList(connection, req.params.listId);
    item = await getItem(connection, itemId);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  emitListUpdated(householdId, item);
  res.status(201).json({ success: true, data: { item }, message: "Item added" });
}

async function updateItem(req, res) {
  normalizeQuantity(req.body);
  const allowed = ["name", "quantity", "category", "notes", "brandPreference"];
  const fields = allowed.filter((field) => Object.prototype.hasOwnProperty.call(req.body, field));
  const hasRepeatChange =
    Object.prototype.hasOwnProperty.call(req.body, "repeatInterval") ||
    Object.prototype.hasOwnProperty.call(req.body, "repeatInFutureLists");

  if (fields.length === 0 && !hasRepeatChange) {
    throw badRequest("At least one editable field is required");
  }

  const connection = await pool.getConnection();
  let householdId;
  let item;

  try {
    await connection.beginTransaction();
    const existing = await requireItemMember(connection, req.params.itemId, req.userId);
    householdId = existing.householdId;
    const assignments = fields.map((field) => `${field} = ?`);
    const values = fields.map((field) => normalizeEditableValue(req.body[field]));
    if (hasRepeatChange) {
      const repeatInterval = normalizeRepeatInterval(req.body);
      assignments.push("repeatInterval = ?");
      values.push(repeatInterval);
      assignments.push("repeatInFutureLists = ?");
      values.push(isRecurring(repeatInterval));
      assignments.push("recurrenceSeriesId = ?");
      values.push(isRecurring(repeatInterval) ? existing.recurrenceSeriesId || existing.itemId : null);
      assignments.push("nextRepeatAt = ?");
      values.push(isRecurring(repeatInterval) ? existing.nextRepeatAt : null);
    }
    await connection.execute(
      `UPDATE grocery_items SET ${assignments.join(", ")} WHERE itemId = ?`,
      [...values, req.params.itemId]
    );
    await touchList(connection, existing.listId);
    item = await getItem(connection, req.params.itemId);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  emitListUpdated(householdId, item);
  res.json({ success: true, data: { item }, message: "Item updated" });
}

async function updateStatus(req, res) {
  const nextStatus = req.body.status;

  const connection = await pool.getConnection();
  let householdId;
  let item;

  try {
    await connection.beginTransaction();
    const existing = await requireItemMember(connection, req.params.itemId, req.userId);
    householdId = existing.householdId;

    if (!canTransitionStatus(existing.status, nextStatus)) {
      throw badRequest(`Invalid status transition from ${existing.status} to ${nextStatus}`, "INVALID_STATUS_TRANSITION");
    }

    await connection.execute("UPDATE grocery_items SET status = ? WHERE itemId = ?", [nextStatus, req.params.itemId]);
    await historyService.write(connection, req.params.itemId, nextStatus, req.userId);
    await touchList(connection, existing.listId);
    item = await getItem(connection, req.params.itemId);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  emitListUpdated(householdId, item);
  res.json({ success: true, data: { item }, message: "Status updated" });
}

async function deleteItem(req, res) {
  const connection = await pool.getConnection();
  let householdId;
  let item;

  try {
    await connection.beginTransaction();
    const existing = await requireItemMember(connection, req.params.itemId, req.userId);
    householdId = existing.householdId;
    await connection.execute("UPDATE grocery_items SET deletedAt = NOW() WHERE itemId = ?", [req.params.itemId]);
    await historyService.write(connection, req.params.itemId, "removed", req.userId);
    await touchList(connection, existing.listId);
    item = await getItem(connection, req.params.itemId);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  emitListUpdated(householdId, item);
  res.json({ success: true, data: { message: "Item removed" }, message: "Item removed" });
}

async function restoreItem(req, res) {
  const connection = await pool.getConnection();
  let householdId;
  let item;

  try {
    await connection.beginTransaction();
    const existing = await requireItemMember(connection, req.params.itemId, req.userId);
    householdId = existing.householdId;
    await connection.execute(
      "UPDATE grocery_items SET deletedAt = NULL, status = 'needed' WHERE itemId = ?",
      [req.params.itemId]
    );
    await historyService.write(connection, req.params.itemId, "restored", req.userId);
    await touchList(connection, existing.listId);
    item = await getItem(connection, req.params.itemId);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  emitListUpdated(householdId, item);
  res.json({ success: true, data: { item }, message: "Item restored" });
}

module.exports = { listItems, listRemovedItems, createItem, updateItem, updateStatus, deleteItem, restoreItem };
