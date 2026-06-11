const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'iedc_fallback_secret_key';

/**
 * Middleware to authenticate client request using JWT
 */
const authenticateJWT = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).json({
      success: false,
      error: 'Authorization header is missing. Please provide a Bearer token.'
    });
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return res.status(401).json({
      success: false,
      error: 'Authorization format must be "Bearer <token>"'
    });
  }

  const token = parts[1];

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      const errorMsg = err.name === 'TokenExpiredError' ? 'Token has expired' : 'Invalid token';
      return res.status(401).json({ success: false, error: errorMsg });
    }

    // Attach decoded user info to request object
    req.user = decoded;
    next();
  });
};

/**
 * Middleware to restrict route access by role
 */
const requireRole = (role) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Unauthorized access' });
    }

    if (req.user.role !== role) {
      return res.status(403).json({
        success: false,
        error: `Forbidden: this action requires '${role}' privilege`
      });
    }

    next();
  };
};

module.exports = {
  authenticateJWT,
  requireRole,
};
