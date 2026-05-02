const jwt = require("jsonwebtoken");
const { unauthorized } = require("../utils/errors");

function auth(req, _res, next) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    return next(unauthorized());
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = payload.userId;
    next();
  } catch (_error) {
    next(unauthorized("Invalid or expired token"));
  }
}

module.exports = auth;
