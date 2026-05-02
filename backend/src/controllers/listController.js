const pool = require("../config/db");
const { id } = require("../utils/ids");
const { badRequest, forbidden, notFound } = require("../utils/errors");
const historyService = require("../services/historyService");
const { requireHouseholdMember, requireListMember } = require("../services/membershipService");

async function listHouseholdLists(req, res) {
  const connection = await pool.getConnection();
  try {
    await requireHouseholdMember(connection, req.params.householdId, req.userId);
    const [lists] = await connection.execute(
      `SELECT sl.listId, sl.householdId, sl.title, sl.isActive, sl.lastUpdated,
              COUNT(gi.itemId) AS itemCount,
              SUM(CASE WHEN gi.status = 'needed' AND gi.deletedAt IS NULL THEN 1 ELSE 0 END) AS neededCount,
              SUM(CASE WHEN gi.status <> 'needed' AND gi.deletedAt IS NULL THEN 1 ELSE 0 END) AS haveCount
       FROM shopping_lists sl
       LEFT JOIN grocery_items gi ON gi.listId = sl.listId
       WHERE sl.householdId = ?
       GROUP BY sl.listId
       ORDER BY sl.isActive DESC, sl.lastUpdated DESC`,
      [req.params.householdId]
    );

    res.json({ success: true, data: lists, message: "Shopping lists loaded" });
  } finally {
    connection.release();
  }
}

async function createShoppingList(req, res) {
  const connection = await pool.getConnection();
  const listId = id();
  const title = (req.body.title || "New Shopping List").trim();
  const copyFromListId = req.body.copyFromListId || null;
  let sourceItems = [];

  try {
    await connection.beginTransaction();
    await requireHouseholdMember(connection, req.params.householdId, req.userId);

    if (copyFromListId) {
      const sourceHouseholdId = await requireListMember(connection, copyFromListId, req.userId);
      if (sourceHouseholdId !== req.params.householdId) {
        throw forbidden("Cannot copy a list from another household");
      }

      const [items] = await connection.execute(
        `SELECT name, quantity, category, notes, brandPreference, repeatInFutureLists, repeatInterval
         FROM grocery_items
         WHERE listId = ? AND deletedAt IS NULL AND repeatInterval IN ('weekly', 'monthly')
         ORDER BY name ASC`,
        [copyFromListId]
      );
      sourceItems = items;
    }

    await connection.execute(
      "UPDATE shopping_lists SET isActive = FALSE WHERE householdId = ? AND isActive = TRUE",
      [req.params.householdId]
    );
    await connection.execute(
      "INSERT INTO shopping_lists (listId, householdId, title, isActive) VALUES (?, ?, ?, TRUE)",
      [listId, req.params.householdId, title]
    );

    for (const item of sourceItems) {
      const itemId = id();
      await connection.execute(
        `INSERT INTO grocery_items
         (itemId, listId, name, quantity, category, notes, brandPreference,
          repeatInFutureLists, repeatInterval, recurrenceSeriesId, addedBy, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, TRUE, ?, ?, ?, 'needed')`,
        [
          itemId,
          listId,
          item.name,
          item.quantity,
          item.category,
          item.notes,
          item.brandPreference,
          item.repeatInterval,
          itemId,
          req.userId
        ]
      );
      await historyService.write(connection, itemId, "added", req.userId);
    }

    await connection.commit();
    res.status(201).json({
      success: true,
      data: { listId, householdId: req.params.householdId, title, copiedItems: sourceItems.length },
      message: "Shopping list created"
    });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function getListSummary(req, res) {
  const connection = await pool.getConnection();
  try {
    await requireListMember(connection, req.params.listId, req.userId);
    const [rows] = await connection.execute(
      "SELECT listId, householdId, title, isActive, lastUpdated FROM shopping_lists WHERE listId = ?",
      [req.params.listId]
    );

    if (rows.length === 0) {
      throw notFound("Shopping list not found");
    }

    res.json({ success: true, data: rows[0], message: "Shopping list loaded" });
  } finally {
    connection.release();
  }
}

async function switchActiveList(req, res) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const householdId = await requireListMember(connection, req.params.listId, req.userId);
    await connection.execute(
      "UPDATE shopping_lists SET isActive = FALSE WHERE householdId = ? AND isActive = TRUE",
      [householdId]
    );
    await connection.execute("UPDATE shopping_lists SET isActive = TRUE WHERE listId = ?", [req.params.listId]);
    await connection.commit();
    res.json({ success: true, data: { householdId, listId: req.params.listId }, message: "Active list changed" });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function deleteShoppingList(req, res) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const householdId = await requireListMember(connection, req.params.listId, req.userId);
    const [targetRows] = await connection.execute(
      "SELECT isActive FROM shopping_lists WHERE listId = ?",
      [req.params.listId]
    );
    if (targetRows.length === 0) {
      throw notFound("Shopping list not found");
    }

    await connection.execute("DELETE FROM shopping_lists WHERE listId = ?", [req.params.listId]);

    let activeListId = null;
    if (targetRows[0].isActive) {
      const [remaining] = await connection.execute(
        "SELECT listId FROM shopping_lists WHERE householdId = ? ORDER BY lastUpdated DESC LIMIT 1",
        [householdId]
      );

      if (remaining.length > 0) {
        activeListId = remaining[0].listId;
        await connection.execute("UPDATE shopping_lists SET isActive = TRUE WHERE listId = ?", [activeListId]);
      } else {
        activeListId = id();
        await connection.execute(
          "INSERT INTO shopping_lists (listId, householdId, title, isActive) VALUES (?, ?, 'Weekly List', TRUE)",
          [activeListId, householdId]
        );
      }
    }

    await connection.commit();
    res.json({ success: true, data: { householdId, activeListId }, message: "Shopping list deleted" });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function finishShopping(req, res) {
  const connection = await pool.getConnection();
  const newListId = id();

  try {
    await connection.beginTransaction();
    const householdId = await requireListMember(connection, req.params.listId, req.userId);

    const [currentLists] = await connection.execute(
      "SELECT title FROM shopping_lists WHERE listId = ? AND isActive = TRUE",
      [req.params.listId]
    );
    if (currentLists.length === 0) {
      throw badRequest("Only the active shopping list can be finished");
    }

    const [items] = await connection.execute(
      `SELECT itemId, name, quantity, category, notes, brandPreference,
              repeatInFutureLists, repeatInterval, status
       FROM grocery_items
       WHERE listId = ? AND deletedAt IS NULL
       ORDER BY name ASC`,
      [req.params.listId]
    );

    if (items.length === 0) {
      throw badRequest("Add at least one item before finishing shopping");
    }

    const missingCount = items.filter((item) => item.status === "needed").length;
    if (missingCount > 0) {
      throw badRequest(`You still have ${missingCount} item${missingCount === 1 ? "" : "s"} in Need it`);
    }

    const title = currentLists[0].title || "Shopping List";
    await connection.execute(
      "UPDATE shopping_lists SET isActive = FALSE WHERE householdId = ? AND isActive = TRUE",
      [householdId]
    );
    await connection.execute(
      "INSERT INTO shopping_lists (listId, householdId, title, isActive) VALUES (?, ?, ?, TRUE)",
      [newListId, householdId, title]
    );

    const recurringItems = items.filter((item) => item.repeatInterval === "weekly" || item.repeatInterval === "monthly");

    await connection.execute(
      `UPDATE grocery_items
       SET recurrenceSeriesId = COALESCE(recurrenceSeriesId, itemId),
           repeatInFutureLists = TRUE,
           nextRepeatAt = CASE repeatInterval
             WHEN 'weekly' THEN DATE_ADD(NOW(), INTERVAL 7 DAY)
             WHEN 'monthly' THEN DATE_ADD(NOW(), INTERVAL 1 MONTH)
             ELSE NULL
           END
       WHERE listId = ? AND repeatInterval IN ('weekly', 'monthly') AND deletedAt IS NULL`,
      [req.params.listId]
    );

    await connection.commit();
    res.json({
      success: true,
      data: { householdId, listId: newListId, title, scheduledItems: recurringItems.length, copiedItems: 0 },
      message: "Shopping finished and recurring items scheduled"
    });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = { listHouseholdLists, createShoppingList, getListSummary, switchActiveList, deleteShoppingList, finishShopping };
