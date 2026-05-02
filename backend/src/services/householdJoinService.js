function normalizeInviteCode(inviteCode) {
  return String(inviteCode || "").trim().toUpperCase();
}

function isDuplicateMembershipError(error) {
  return error?.code === "ER_DUP_ENTRY";
}

module.exports = { normalizeInviteCode, isDuplicateMembershipError };
