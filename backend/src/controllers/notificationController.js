const pool = require("../config/db");
const notificationService = require("../services/notificationService");
const { requireHouseholdMember } = require("../services/membershipService");

async function sendNotification(req, res) {
  const connection = await pool.getConnection();
  try {
    await requireHouseholdMember(connection, req.body.householdId, req.userId);
  } finally {
    connection.release();
  }

  const result = await notificationService.send(req.body.householdId, req.body.type, req.body.message, req.body.title);
  res.json({ success: true, data: result, message: "Notification processed" });
}

async function registerToken(req, res) {
  const result = await notificationService.registerToken(req.userId, req.body.token, req.body.platform);
  res.status(201).json({ success: true, data: result, message: "Notification token registered" });
}

module.exports = { sendNotification, registerToken };
