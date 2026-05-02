const pool = require("../config/db");
const { id, inviteCode } = require("../utils/ids");
const { conflict, forbidden, notFound } = require("../utils/errors");
const { requireHouseholdMember } = require("../services/membershipService");
const { normalizeInviteCode, isDuplicateMembershipError } = require("../services/householdJoinService");
const listController = require("./listController");

async function listMyHouseholds(req, res) {
  const [households] = await pool.execute(
    `SELECT h.householdId, h.name, h.inviteCode, hm.role, sl.listId
     FROM household_members hm
     JOIN households h ON h.householdId = hm.householdId
     JOIN shopping_lists sl ON sl.householdId = h.householdId AND sl.isActive = TRUE
     WHERE hm.userId = ?
     ORDER BY hm.joinedAt DESC`,
    [req.userId]
  );

  res.json({ success: true, data: households, message: "Households loaded" });
}

async function createHousehold(req, res) {
  const connection = await pool.getConnection();
  const householdId = id();
  const memberId = id();
  const listId = id();
  const code = inviteCode();

  try {
    await connection.beginTransaction();
    await connection.execute(
      "INSERT INTO households (householdId, name, inviteCode, createdBy) VALUES (?, ?, ?, ?)",
      [householdId, req.body.name.trim(), code, req.userId]
    );
    await connection.execute(
      "INSERT INTO household_members (memberId, householdId, userId, role) VALUES (?, ?, ?, 'admin')",
      [memberId, householdId, req.userId]
    );
    await connection.execute(
      "INSERT INTO shopping_lists (listId, householdId, title, isActive) VALUES (?, ?, 'Weekly List', TRUE)",
      [listId, householdId]
    );
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  res.status(201).json({
    success: true,
    data: { householdId, inviteCode: code, listId },
    message: "Household created"
  });
}

async function joinHousehold(req, res) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    const [households] = await connection.execute(
      "SELECT householdId FROM households WHERE inviteCode = ?",
      [normalizeInviteCode(req.body.inviteCode)]
    );

    if (households.length === 0) {
      throw notFound("Invite code not found");
    }

    const householdId = households[0].householdId;
    const [lists] = await connection.execute(
      "SELECT listId FROM shopping_lists WHERE householdId = ? AND isActive = TRUE",
      [householdId]
    );

    try {
      await connection.execute(
        "INSERT INTO household_members (memberId, householdId, userId, role) VALUES (?, ?, ?, 'member')",
        [id(), householdId, req.userId]
      );
    } catch (error) {
      if (isDuplicateMembershipError(error)) {
        throw conflict("You are already a member of this household");
      }
      throw error;
    }

    await connection.commit();
    res.status(201).json({
      success: true,
      data: { householdId, listId: lists[0].listId },
      message: "Joined household"
    });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function getHousehold(req, res) {
  const connection = await pool.getConnection();
  try {
    await requireHouseholdMember(connection, req.params.id, req.userId);
    const [households] = await connection.execute(
      "SELECT householdId, name, inviteCode, createdBy, createdAt FROM households WHERE householdId = ?",
      [req.params.id]
    );
    const [members] = await connection.execute(
      `SELECT u.userId, u.name, hm.role
       FROM household_members hm
       JOIN users u ON u.userId = hm.userId
       WHERE hm.householdId = ?
       ORDER BY hm.joinedAt ASC`,
      [req.params.id]
    );

    if (households.length === 0) {
      throw notFound("Household not found");
    }

    res.json({ success: true, data: { household: households[0], members }, message: "Household loaded" });
  } finally {
    connection.release();
  }
}

async function getMembers(req, res) {
  const connection = await pool.getConnection();
  try {
    await requireHouseholdMember(connection, req.params.id, req.userId);
    const [members] = await connection.execute(
      `SELECT u.userId, u.name, hm.role
       FROM household_members hm
       JOIN users u ON u.userId = hm.userId
       WHERE hm.householdId = ?
       ORDER BY hm.joinedAt ASC`,
      [req.params.id]
    );
    res.json({ success: true, data: members, message: "Members loaded" });
  } finally {
    connection.release();
  }
}

async function deleteHousehold(req, res) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const member = await requireHouseholdMember(connection, req.params.id, req.userId);
    if (member.role !== "admin") {
      throw forbidden("Only household admins can delete a household");
    }

    await connection.execute("DELETE FROM households WHERE householdId = ?", [req.params.id]);
    await connection.commit();
    res.json({ success: true, data: { message: "Household deleted" }, message: "Household deleted" });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = {
  listMyHouseholds,
  createHousehold,
  joinHousehold,
  getHousehold,
  getMembers,
  deleteHousehold,
  listHouseholdLists: listController.listHouseholdLists,
  createShoppingList: listController.createShoppingList
};
