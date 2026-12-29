const { body, param, query } = require('express-validator');
const mongoose = require('mongoose');

const isFutureDate = (value) => {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error('Date must be a valid ISO date string');
  }
  if (parsed.getTime() <= Date.now()) {
    throw new Error('Event date must be in the future');
  }
  return true;
};

const isStrictPositiveInteger = (value) => {
  if (typeof value === 'boolean' || value === null || value === '') {
    throw new Error('Total seats must be a positive integer');
  }
  const num = Number(value);
  if (!Number.isInteger(num) || num < 1) {
    throw new Error('Total seats must be a positive integer');
  }
  return true;
};

const rejectBookedSeatsModification = (value, { req }) => {
  if (Object.prototype.hasOwnProperty.call(req.body || {}, 'bookedSeats')) {
    throw new Error('bookedSeats cannot be modified directly');
  }
  return value !== undefined || true;
};

const eventIdValidation = [
  param('id').custom((value) => {
    if (!mongoose.Types.ObjectId.isValid(value)) {
      throw new Error('Invalid event ID');
    }
    return true;
  }),
];

const bookingIdValidation = [
  param('id').custom((value) => {
    if (!mongoose.Types.ObjectId.isValid(value)) {
      throw new Error('Invalid booking ID');
    }
    return true;
  }),
];

const listEventsValidation = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer')
    .toInt(),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be an integer between 1 and 100')
    .toInt(),
  query('search')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Search query must not exceed 100 characters'),
  query('includePast')
    .optional()
    .isIn(['true', 'false'])
    .withMessage('includePast must be true or false'),
];

const createEventValidation = [
  body('title')
    .isString()
    .withMessage('Title must be a string')
    .trim()
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ max: 150 })
    .withMessage('Title must not exceed 150 characters'),
  body('description')
    .isString()
    .withMessage('Description must be a string')
    .trim()
    .notEmpty()
    .withMessage('Description is required')
    .isLength({ max: 2000 })
    .withMessage('Description must not exceed 2000 characters'),
  body('date')
    .notEmpty()
    .withMessage('Date is required')
    .custom(isFutureDate),
  body('venue')
    .isString()
    .withMessage('Venue must be a string')
    .trim()
    .notEmpty()
    .withMessage('Venue is required')
    .isLength({ max: 200 })
    .withMessage('Venue must not exceed 200 characters'),
  body('totalSeats')
    .exists({ checkNull: true })
    .withMessage('Total seats is required')
    .custom(isStrictPositiveInteger)
    .toInt(),
  body('bookedSeats').custom(rejectBookedSeatsModification),
];

const updateEventValidation = [
  ...eventIdValidation,
  body('bookedSeats').custom(rejectBookedSeatsModification),
  body('title')
    .optional()
    .isString()
    .withMessage('Title must be a string')
    .trim()
    .notEmpty()
    .withMessage('Title cannot be empty')
    .isLength({ max: 150 })
    .withMessage('Title must not exceed 150 characters'),
  body('description')
    .optional()
    .isString()
    .withMessage('Description must be a string')
    .trim()
    .notEmpty()
    .withMessage('Description cannot be empty')
    .isLength({ max: 2000 })
    .withMessage('Description must not exceed 2000 characters'),
  body('date')
    .optional()
    .custom(isFutureDate),
  body('venue')
    .optional()
    .isString()
    .withMessage('Venue must be a string')
    .trim()
    .notEmpty()
    .withMessage('Venue cannot be empty')
    .isLength({ max: 200 })
    .withMessage('Venue must not exceed 200 characters'),
  body('totalSeats')
    .optional()
    .custom(isStrictPositiveInteger)
    .toInt(),
];

module.exports = {
  eventIdValidation,
  bookingIdValidation,
  listEventsValidation,
  createEventValidation,
  updateEventValidation,
};
