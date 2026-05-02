const admin = require("firebase-admin");
const { id } = require("../utils/ids");
const pool = require("../config/db");

let tokenTableReady = false;
let firebaseAppChecked = false;
let firebaseReady = false;

async function ensureTokenTable() {
  if (tokenTableReady) return;

  await pool.execute(`
    CREATE TABLE IF NOT EXISTS notification_tokens (
      tokenId CHAR(36) PRIMARY KEY,
      userId CHAR(36) NOT NULL,
      token VARCHAR(255) NOT NULL UNIQUE,
      platform VARCHAR(30) NULL,
      createdAt DATETIME DEFAULT NOW(),
      updatedAt DATETIME DEFAULT NOW() ON UPDATE NOW(),
      CONSTRAINT fk_notification_tokens_user_runtime
        FOREIGN KEY (userId) REFERENCES users(userId)
        ON DELETE CASCADE
    ) ENGINE=InnoDB
  `);

  tokenTableReady = true;
}

function getFirebaseCredential() {
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    return admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON));
  }

  if (process.env.FIREBASE_SERVICE_ACCOUNT_PATH || process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    return admin.credential.applicationDefault();
  }

  return null;
}

function getMessaging() {
  if (!firebaseAppChecked) {
    firebaseAppChecked = true;
    const credential = getFirebaseCredential();

    if (credential) {
      if (admin.apps.length === 0) {
        admin.initializeApp({ credential });
      }
      firebaseReady = true;
    }
  }

  return firebaseReady ? admin.messaging() : null;
}

async function registerToken(userId, token, platform) {
  await ensureTokenTable();

  await pool.execute(
    `INSERT INTO notification_tokens (tokenId, userId, token, platform)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE userId = VALUES(userId), platform = VALUES(platform), updatedAt = NOW()`,
    [id(), userId, token, platform || null]
  );

  return { registered: true };
}

async function send(householdId, type, message, title = "Smart Grocery") {
  await ensureTokenTable();

  const [members] = await pool.execute(
    "SELECT userId FROM household_members WHERE householdId = ?",
    [householdId]
  );

  if (members.length === 0) {
    return { recorded: 0, push: { attempted: false, sent: 0, failed: 0, skipped: "No household members" } };
  }

  const values = members.map((member) => [id(), member.userId, householdId, type, message]);
  await pool.query(
    "INSERT INTO notifications (notifId, userId, householdId, type, message) VALUES ?",
    [values]
  );

  const [tokens] = await pool.execute(
    `SELECT nt.token
     FROM notification_tokens nt
     JOIN household_members hm ON hm.userId = nt.userId
     WHERE hm.householdId = ?`,
    [householdId]
  );

  const messaging = getMessaging();
  if (!messaging) {
    return {
      recorded: members.length,
      push: {
        attempted: false,
        sent: 0,
        failed: 0,
        skipped: "Firebase credentials are not configured"
      }
    };
  }

  if (tokens.length === 0) {
    return {
      recorded: members.length,
      push: {
        attempted: false,
        sent: 0,
        failed: 0,
        skipped: "No registered device tokens"
      }
    };
  }

  const response = await messaging.sendEachForMulticast({
    tokens: tokens.map((row) => row.token),
    notification: {
      title,
      body: message
    },
    data: {
      householdId,
      type
    }
  });

  return {
    recorded: members.length,
    push: {
      attempted: true,
      sent: response.successCount,
      failed: response.failureCount
    }
  };
}

module.exports = { registerToken, send };
