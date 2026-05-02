const crypto = require("crypto");

function id() {
  return crypto.randomUUID();
}

function inviteCode() {
  return Math.random().toString(36).slice(2, 10).toUpperCase();
}

module.exports = { id, inviteCode };
