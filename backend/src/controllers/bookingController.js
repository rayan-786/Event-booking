const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const bookingService = require('../services/bookingService');

const createBooking = asyncHandler(async (req, res) => {
  const booking = await bookingService.bookEvent(req.params.id, req.user._id);
  return sendSuccess(res, 201, 'Seat booked successfully', { booking });
});

const listMyBookings = asyncHandler(async (req, res) => {
  const bookings = await bookingService.getUserBookings(req.user._id);
  return sendSuccess(res, 200, 'Bookings retrieved successfully', { bookings });
});

const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await bookingService.cancelBooking(req.params.id, req.user._id);
  return sendSuccess(res, 200, 'Booking cancelled successfully', { booking });
});

module.exports = { createBooking, listMyBookings, cancelBooking };
