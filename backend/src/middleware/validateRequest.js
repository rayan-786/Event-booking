const { validationResult } = require('express-validator');
const AppError = require('../utils/AppError');

const validateRequest = (req, _res, next) => {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const formatted = result.array({ onlyFirstError: true }).map((err) => ({
      field: err.path,
      message: err.msg,
    }));
    const firstMessage = formatted[0]?.message || 'Validation failed';
    return next(new AppError(firstMessage, 400, formatted));
  }
  return next();
};

module.exports = validateRequest;
