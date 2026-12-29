const mongoose = require('mongoose');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { verifyJwt } = require('../utils/jwt');
const asyncHandler = require('../utils/asyncHandler');

const verifyToken = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('Authentication token is required', 401));
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next(new AppError('Authentication token is required', 401));
  }

  let decoded;
  try {
    decoded = verifyJwt(token);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new AppError('Authentication token has expired', 401));
    }
    if (err.name === 'NotBeforeError') {
      return next(new AppError('Authentication token is not yet active', 401));
    }
    return next(new AppError('Invalid authentication token', 401));
  }

  if (!decoded?.sub || !mongoose.Types.ObjectId.isValid(decoded.sub)) {
    return next(new AppError('Invalid authentication token', 401));
  }

  const user = await User.findById(decoded.sub).select('name email role');
  if (!user) {
    return next(new AppError('User associated with this token no longer exists', 401));
  }

  req.user = user;
  return next();
});

const authorizeRoles = (...allowedRoles) => (req, _res, next) => {
  if (!req.user) {
    return next(new AppError('Authentication required', 401));
  }

  if (!allowedRoles.includes(req.user.role)) {
    return next(new AppError('You do not have permission to perform this action', 403));
  }

  return next();
};

module.exports = { verifyToken, authorizeRoles };
