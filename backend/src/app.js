require("dotenv").config();

const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/auth");
const householdRoutes = require("./routes/households");
const listRoutes = require("./routes/lists");
const shoppingListRoutes = require("./routes/shoppingLists");
const itemRoutes = require("./routes/items");
const notificationRoutes = require("./routes/notifications");
const { notFoundHandler, errorHandler } = require("./middleware/errorHandler");

const app = express();

app.use(cors({
  origin: process.env.FRONTEND_URL,
  credentials: true
}));
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ success: true, data: { status: "ok" }, message: "Smart Grocery API is running" });
});

app.use("/api/auth", authRoutes);
app.use("/api/households", householdRoutes);
app.use("/api/lists", listRoutes);
app.use("/api/shopping-lists", shoppingListRoutes);
app.use("/api/items", itemRoutes);
app.use("/api/notifications", notificationRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
