const { forbidden } = require('../utils/apiResponse');

const ROLE_PERMISSIONS = {
  admin: ['*'],
  freelancer: [
    'gig:create', 'gig:edit', 'gig:delete',
    'order:deliver', 'order:revision:respond',
    'review:write', 'profile:edit',
  ],
  client: [
    'order:create', 'order:revision:request', 'order:cancel',
    'review:write', 'profile:edit',
  ],
};

/**
 * Authorize by role(s)
 * @param  {...string} roles - Allowed roles
 */
const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role) && !ROLE_PERMISSIONS[req.user.role]?.includes('*')) {
    return forbidden(res, `Role '${req.user.role}' is not authorized for this action.`);
  }
  next();
};

/**
 * Authorize by permission string
 * @param  {...string} permissions - Required permissions
 */
const requirePermission = (...permissions) => (req, res, next) => {
  const userPerms = ROLE_PERMISSIONS[req.user.role] || [];
  if (userPerms.includes('*')) return next();

  const hasAll = permissions.every(p => userPerms.includes(p));
  if (!hasAll) {
    return forbidden(res, 'You do not have permission to perform this action.');
  }
  next();
};

module.exports = { authorize, requirePermission };
