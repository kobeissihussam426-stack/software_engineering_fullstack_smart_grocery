class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const badRequest = (message, code = "BAD_REQUEST") => new ApiError(400, code, message);
const unauthorized = (message = "Authentication required") => new ApiError(401, "UNAUTHORIZED", message);
const forbidden = (message = "Access denied") => new ApiError(403, "FORBIDDEN", message);
const notFound = (message = "Resource not found") => new ApiError(404, "NOT_FOUND", message);
const conflict = (message) => new ApiError(409, "CONFLICT", message);

module.exports = { ApiError, badRequest, unauthorized, forbidden, notFound, conflict };
