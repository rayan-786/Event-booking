const express = require('express');
const bookingController = require('../controllers/bookingController');
const { verifyToken } = require('../middleware/auth');
const { bookingIdValidation } = require('../validators/eventValidators');
const validateRequest = require('../middleware/validateRequest');

const router = express.Router();

router.get('/my', verifyToken, bookingController.listMyBookings);
router.patch(
  '/:id/cancel',
  verifyToken,
  bookingIdValidation,
  validateRequest,
  bookingController.cancelBooking
);

module.exports = router;
