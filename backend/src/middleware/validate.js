const { validationResult } = require("express-validator");
const { badRequest } = require("../utils/errors");

function validate(req, _res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  const message = result.array().map((error) => error.msg).join(", ");
  next(badRequest(message, "VALIDATION_ERROR"));
}

module.exports = validate;
