const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const pool = require("../config/db");
const { id } = require("../utils/ids");
const { badRequest, conflict, unauthorized } = require("../utils/errors");

function issueToken(userId) {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: "7d" });
}

async function register(req, res) {
  const { name, email, password } = req.body;
  const normalizedEmail = email.toLowerCase();
  const userId = id();
  const passwordHash = await bcrypt.hash(password, 10);

  try {
    await pool.execute(
      "INSERT INTO users (userId, name, email, passwordHash) VALUES (?, ?, ?, ?)",
      [userId, name.trim(), normalizedEmail, passwordHash]
    );
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      throw conflict("Email is already registered");
    }
    throw error;
  }

  res.status(201).json({
    success: true,
    data: { userId, token: issueToken(userId) },
    message: "Account created"
  });
}

async function login(req, res) {
  const { email, password } = req.body;
  const [rows] = await pool.execute(
    "SELECT userId, name, passwordHash FROM users WHERE email = ?",
    [email.toLowerCase()]
  );

  if (rows.length === 0) {
    throw unauthorized("Invalid email or password");
  }

  const user = rows[0];
  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) {
    throw unauthorized("Invalid email or password");
  }

  res.json({
    success: true,
    data: { userId: user.userId, token: issueToken(user.userId), name: user.name },
    message: "Login successful"
  });
}

function logout(_req, res) {
  res.json({ success: true, data: { message: "Logged out" }, message: "Logged out" });
}

function ensureJwtSecret() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw badRequest("JWT_SECRET must be at least 32 characters");
  }
}

module.exports = { register, login, logout, ensureJwtSecret };
