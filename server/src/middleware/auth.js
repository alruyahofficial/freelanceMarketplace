const { verifyAccessToken } = require('../utils/jwt');
const { unauthorized } = require('../utils/apiResponse');
const User = require('../models/User');

const protect = async (req, res, next) => {
  try {
    let token;

    if (req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return unauthorized(res, 'Access denied. No token provided.');
    }

    const decoded = verifyAccessToken(token);
    const user = await User.findById(decoded.id).select('-passwordHash');

    if (!user) {
      return unauthorized(res, 'User no longer exists.');
    }

    if (!user.isActive) {
      return unauthorized(res, 'Account has been deactivated.');
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return unauthorized(res, 'Token expired. Please refresh.');
    }
    return unauthorized(res, 'Invalid token.');
  }
};

module.exports = { protect };
