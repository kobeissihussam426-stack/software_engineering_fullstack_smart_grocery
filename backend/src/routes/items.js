const express = require("express");
const { body, param } = require("express-validator");
const validate = require("../middleware/validate");
const auth = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");
const controller = require("../controllers/itemController");

const router = express.Router();

router.use(auth);

router.put(
  "/:itemId",
  [
    param("itemId").isUUID().withMessage("Invalid item id"),
    body("name").optional().trim().isLength({ min: 1, max: 100 }).withMessage("Item name must be 1 to 100 characters"),
    body("quantity")
      .optional({ nullable: true, checkFalsy: true })
      .trim()
      .isLength({ max: 50 })
      .withMessage("Quantity is too long"),
    body("quantityAmount")
      .optional({ nullable: true, checkFalsy: true })
      .trim()
      .matches(/^\d+(\.\d+)?$/)
      .withMessage("Quantity amount must be a positive number")
      .bail()
      .custom((value) => Number(value) > 0)
      .withMessage("Quantity amount must be greater than zero"),
    body("quantityUnit").optional({ nullable: true }).trim().isLength({ max: 20 }).withMessage("Quantity unit is too long"),
    body("category").optional({ nullable: true }).trim().isLength({ max: 50 }).withMessage("Category is too long"),
    body("notes").optional({ nullable: true }).trim().isLength({ max: 1000 }).withMessage("Notes are too long"),
    body("brandPreference").optional({ nullable: true }).trim().isLength({ max: 100 }).withMessage("Brand preference is too long"),
    body("repeatInFutureLists").optional().isBoolean().withMessage("Repeat setting must be true or false"),
    body("repeatInterval").optional().isIn(["none", "weekly", "monthly"]).withMessage("Repeat interval must be none, weekly, or monthly")
  ],
  validate,
  asyncHandler(controller.updateItem)
);

router.patch(
  "/:itemId/status",
  [
    param("itemId").isUUID().withMessage("Invalid item id"),
    body("status").isIn(["needed", "picked"]).withMessage("Status must be needed or picked")
  ],
  validate,
  asyncHandler(controller.updateStatus)
);

router.delete(
  "/:itemId",
  [param("itemId").isUUID().withMessage("Invalid item id")],
  validate,
  asyncHandler(controller.deleteItem)
);

router.post(
  "/:itemId/restore",
  [param("itemId").isUUID().withMessage("Invalid item id")],
  validate,
  asyncHandler(controller.restoreItem)
);

module.exports = router;
