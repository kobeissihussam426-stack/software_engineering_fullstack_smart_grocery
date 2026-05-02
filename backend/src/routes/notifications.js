const express = require("express");
const { body } = require("express-validator");
const validate = require("../middleware/validate");
const auth = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");
const controller = require("../controllers/notificationController");

const router = express.Router();

router.use(auth);

router.post(
  "/tokens",
  [
    body("token").trim().isLength({ min: 10, max: 255 }).withMessage("Valid notification token is required"),
    body("platform").optional({ nullable: true }).trim().isLength({ min: 1, max: 30 }).withMessage("Invalid platform")
  ],
  validate,
  asyncHandler(controller.registerToken)
);

router.post(
  "/send",
  [
    body("householdId").isUUID().withMessage("Invalid household id"),
    body("title").optional({ nullable: true }).trim().isLength({ min: 1, max: 100 }).withMessage("Notification title is too long"),
    body("type").trim().isLength({ min: 1, max: 50 }).withMessage("Notification type is required"),
    body("message").trim().isLength({ min: 1, max: 1000 }).withMessage("Notification message is required")
  ],
  validate,
  asyncHandler(controller.sendNotification)
);

module.exports = router;
