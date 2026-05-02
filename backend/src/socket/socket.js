const jwt = require("jsonwebtoken");
const pool = require("../config/db");
const { setIo } = require("../services/socketEvents");

function configureSocket(io) {
  setIo(io);

  io.use((socket, next) => {
    const token = socket.handshake.auth && socket.handshake.auth.token;
    if (!token) {
      return next(new Error("Authentication required"));
    }

    try {
      socket.user = jwt.verify(token, process.env.JWT_SECRET);
      next();
    } catch (_error) {
      next(new Error("Invalid token"));
    }
  });

  io.on("connection", (socket) => {
    socket.on("join_household", async (householdId) => {
      const [rows] = await pool.execute(
        "SELECT memberId FROM household_members WHERE householdId = ? AND userId = ?",
        [householdId, socket.user.userId]
      );

      if (rows.length === 1) {
        socket.join(`household:${householdId}`);
      }
    });
  });
}

module.exports = configureSocket;
