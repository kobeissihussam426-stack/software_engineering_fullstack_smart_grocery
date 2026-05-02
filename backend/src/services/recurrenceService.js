const { id } = require("../utils/ids");
const historyService = require("./historyService");

const intervals = new Set(["none", "weekly", "monthly"]);

function normalizeRepeatInterval(body = {}) {
  if (typeof body.repeatInterval === "string" && intervals.has(body.repeatInterval)) {
    return body.repeatInterval;
  }

  if (Object.prototype.hasOwnProperty.call(body, "repeatInFutureLists")) {
    return body.repeatInFutureLists === false ? "none" : "weekly";
  }

  return "none";
}

function isRecurring(interval) {
  return interval === "weekly" || interval === "monthly";
}

async function materializeDueRecurringItems(connection, listId, householdId, userId) {
  const [activeRows] = await connection.execute(
    "SELECT isActive FROM shopping_lists WHERE listId = ?",
    [listId]
  );

  if (activeRows.length === 0 || !activeRows[0].isActive) {
    return 0;
  }

  const [dueItems] = await connection.execute(
    `SELECT gi.name, gi.quantity, gi.category, gi.notes, gi.brandPreference,
            gi.repeatInterval, gi.recurrenceSeriesId
     FROM grocery_items gi
     JOIN shopping_lists sl ON sl.listId = gi.listId
     WHERE sl.householdId = ?
       AND gi.listId <> ?
       AND gi.deletedAt IS NULL
       AND gi.repeatInterval IN ('weekly', 'monthly')
       AND gi.nextRepeatAt IS NOT NULL
       AND gi.nextRepeatAt <= NOW()
       AND NOT EXISTS (
         SELECT 1
         FROM grocery_items activeItem
         WHERE activeItem.listId = ?
           AND activeItem.deletedAt IS NULL
           AND activeItem.recurrenceSeriesId = gi.recurrenceSeriesId
       )
       AND NOT EXISTS (
         SELECT 1
         FROM grocery_items newerItem
         JOIN shopping_lists newerList ON newerList.listId = newerItem.listId
         WHERE newerList.householdId = sl.householdId
           AND newerItem.deletedAt IS NULL
           AND newerItem.repeatInterval IN ('weekly', 'monthly')
           AND newerItem.recurrenceSeriesId = gi.recurrenceSeriesId
           AND newerItem.updatedAt > gi.updatedAt
       )
     ORDER BY gi.nextRepeatAt ASC, gi.name ASC`,
    [householdId, listId, listId]
  );

  for (const item of dueItems) {
    const itemId = id();
    await connection.execute(
      `INSERT INTO grocery_items
       (itemId, listId, name, quantity, category, notes, brandPreference,
        repeatInFutureLists, repeatInterval, recurrenceSeriesId, nextRepeatAt, addedBy, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, TRUE, ?, ?, NULL, ?, 'needed')`,
      [
        itemId,
        listId,
        item.name,
        item.quantity,
        item.category,
        item.notes,
        item.brandPreference,
        item.repeatInterval,
        item.recurrenceSeriesId,
        userId
      ]
    );
    await historyService.write(connection, itemId, "recurrence_added", userId);
  }

  return dueItems.length;
}

module.exports = { normalizeRepeatInterval, isRecurring, materializeDueRecurringItems };
