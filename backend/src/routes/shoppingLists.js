const express = require("express");
const { param } = require("express-validator");
const validate = require("../middleware/validate");
const auth = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");
const controller = require("../controllers/listController");

const router = express.Router();

router.use(auth);

router.get(
  "/:listId",
  [param("listId").isUUID().withMessage("Invalid list id")],
  validate,
  asyncHandler(controller.getListSummary)
);

router.patch(
  "/:listId/finish",
  [param("listId").isUUID().withMessage("Invalid list id")],
  validate,
  asyncHandler(controller.finishShopping)
);

router.patch(
  "/:listId/activate",
  [param("listId").isUUID().withMessage("Invalid list id")],
  validate,
  asyncHandler(controller.switchActiveList)
);

router.delete(
  "/:listId",
  [param("listId").isUUID().withMessage("Invalid list id")],
  validate,
  asyncHandler(controller.deleteShoppingList)
);

module.exports = router;
