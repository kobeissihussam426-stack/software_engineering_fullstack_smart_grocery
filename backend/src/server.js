require("dotenv").config();

const http = require("http");
const { Server } = require("socket.io");
const app = require("./app");
const configureSocket = require("./socket/socket");
const { ensureJwtSecret } = require("./controllers/authController");
const { ensureRecurringItemColumns } = require("./services/schemaService");

const port = process.env.PORT || 4000;

ensureJwtSecret();

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL,
    credentials: true
  }
});

configureSocket(io);

async function start() {
  await ensureRecurringItemColumns();
  server.listen(port, () => {
    console.log(`Smart Grocery API listening on port ${port}`);
  });
}

start().catch((error) => {
  console.error("Failed to start Smart Grocery API", error);
  process.exit(1);
});
