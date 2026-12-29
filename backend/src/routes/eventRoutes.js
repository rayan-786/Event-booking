const express = require('express');
const eventController = require('../controllers/eventController');
const bookingController = require('../controllers/bookingController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');
const {
  eventIdValidation,
  listEventsValidation,
  createEventValidation,
  updateEventValidation,
} = require('../validators/eventValidators');
const validateRequest = require('../middleware/validateRequest');

const router = express.Router();

// Public event listing
router.get('/', listEventsValidation, validateRequest, eventController.listEvents);

// Admin-only event management
router.post(
  '/',
  verifyToken,
  authorizeRoles('admin'),
  createEventValidation,
  validateRequest,
  eventController.createEvent
);

router.put(
  '/:id',
  verifyToken,
  authorizeRoles('admin'),
  updateEventValidation,
  validateRequest,
  eventController.updateEvent
);

// Authenticated booking endpoint for an event
router.post(
  '/:id/book',
  verifyToken,
  eventIdValidation,
  validateRequest,
  bookingController.createBooking
);

module.exports = router;
