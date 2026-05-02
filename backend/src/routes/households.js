const express = require("express");
const { body, param } = require("express-validator");
const validate = require("../middleware/validate");
const auth = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");
const controller = require("../controllers/householdController");

const router = express.Router();

router.use(auth);

router.get("/", asyncHandler(controller.listMyHouseholds));

router.post(
  "/",
  [body("name").trim().isLength({ min: 2, max: 100 }).withMessage("Household name must be 2 to 100 characters")],
  validate,
  asyncHandler(controller.createHousehold)
);

router.post(
  "/join",
  [body("inviteCode").trim().isLength({ min: 8, max: 20 }).withMessage("Invite code is required")],
  validate,
  asyncHandler(controller.joinHousehold)
);

router.get(
  "/:householdId/lists",
  [param("householdId").isUUID().withMessage("Invalid household id")],
  validate,
  asyncHandler(controller.listHouseholdLists)
);

router.post(
  "/:householdId/lists",
  [param("householdId").isUUID().withMessage("Invalid household id")],
  validate,
  asyncHandler(controller.createShoppingList)
);

router.get(
  "/:id",
  [param("id").isUUID().withMessage("Invalid household id")],
  validate,
  asyncHandler(controller.getHousehold)
);

router.get(
  "/:id/members",
  [param("id").isUUID().withMessage("Invalid household id")],
  validate,
  asyncHandler(controller.getMembers)
);

router.delete(
  "/:id",
  [param("id").isUUID().withMessage("Invalid household id")],
  validate,
  asyncHandler(controller.deleteHousehold)
);

module.exports = router;
