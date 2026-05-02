const express = require("express");
const { body, param, query } = require("express-validator");
const validate = require("../middleware/validate");
const auth = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");
const itemController = require("../controllers/itemController");
const historyController = require("../controllers/historyController");

const router = express.Router();

router.use(auth);

router.get(
  "/:listId/items/removed",
  [param("listId").isUUID().withMessage("Invalid list id")],
  validate,
  asyncHandler(itemController.listRemovedItems)
);

router.get(
  "/:listId/items",
  [
    param("listId").isUUID().withMessage("Invalid list id"),
    query("status").optional().isIn(["needed", "picked", "purchased"]).withMessage("Invalid status filter"),
    query("category").optional().trim().isLength({ min: 1, max: 50 }).withMessage("Invalid category filter"),
    query("q").optional().trim().isLength({ min: 1, max: 100 }).withMessage("Invalid search query")
  ],
  validate,
  asyncHandler(itemController.listItems)
);

router.post(
  "/:listId/items",
  [
    param("listId").isUUID().withMessage("Invalid list id"),
    body("name").trim().isLength({ min: 1, max: 100 }).withMessage("Item name is required"),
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
  asyncHandler(itemController.createItem)
);

router.get(
  "/:listId/history",
  [param("listId").isUUID().withMessage("Invalid list id")],
  validate,
  asyncHandler(historyController.listHistory)
);

module.exports = router;
