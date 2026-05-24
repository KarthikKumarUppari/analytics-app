/**
 * Role-Based Access Control (RBAC) Middleware
 *
 * Returns a middleware that restricts access to users whose role
 * is in the provided allow-list. Must be used AFTER the authenticate
 * middleware (which sets req.user).
 *
 * Usage:
 *   router.delete('/users/:id', authenticate, authorize('admin'), handler);
 *   router.get('/reports', authenticate, authorize('admin', 'manager'), handler);
 *
 * @param {...string} roles - Allowed roles (e.g. 'admin', 'manager')
 * @returns {Function} Express middleware
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    // authenticate middleware must run first
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required role(s): ${roles.join(', ')}. Your role: ${req.user.role}.`,
      });
    }

    next();
  };
};

export default authorize;
