const jwt = require('jsonwebtoken');

function unauthorized(message) {
  const error = new Error(message);
  error.status = 401;
  return error;
}

// Reads "Authorization: Bearer <token>", verifies it, and sets req.user.
module.exports = function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');

  if (scheme !== 'Bearer' || !token) {
    return next(unauthorized('Please log in to continue.'));
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.id };
    next();
  } catch {
    next(unauthorized('Your session has expired. Please log in again.'));
  }
};
