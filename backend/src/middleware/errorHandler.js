const { ApiError } = require("../utils/errors");

function notFoundHandler(_req, _res, next) {
  next(new ApiError(404, "NOT_FOUND", "Route not found"));
}

function errorHandler(error, _req, res, _next) {
  if (error instanceof ApiError) {
    return res.status(error.status).json({
      success: false,
      error: { code: error.code, message: error.message }
    });
  }

  console.error(error);
  return res.status(500).json({
    success: false,
    error: { code: "INTERNAL_ERROR", message: "Unexpected server error" }
  });
}

module.exports = { notFoundHandler, errorHandler };
