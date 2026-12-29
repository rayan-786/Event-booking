const mongoose = require('mongoose');
const Event = require('../models/Event');
const Booking = require('../models/Booking');
const AppError = require('../utils/AppError');
const { formatEvent } = require('./eventService');

const formatBooking = (bookingDoc, overrideEvent = null) => {
  const booking = typeof bookingDoc.toObject === 'function' ? bookingDoc.toObject() : bookingDoc;
  const eventData = overrideEvent || booking.event;

  return {
    id: booking._id.toString(),
    user: booking.user ? booking.user.toString() : null,
    status: booking.status,
    cancelledAt: booking.cancelledAt || null,
    createdAt: booking.createdAt,
    updatedAt: booking.updatedAt,
    event:
      eventData && typeof eventData === 'object' && eventData.title
        ? formatEvent(eventData)
        : eventData
          ? eventData.toString()
          : null,
  };
};

const bookEvent = async (eventId, userId) => {
  const session = await mongoose.startSession();
  let result = null;

  try {
    await session.withTransaction(async () => {
      result = null;
      const now = new Date();

      // Atomic conditional update prevents overbooking even under concurrent requests.
      const reservedEvent = await Event.findOneAndUpdate(
        {
          _id: eventId,
          date: { $gt: now },
          $expr: { $lt: ['$bookedSeats', '$totalSeats'] },
        },
        { $inc: { bookedSeats: 1 } },
        { new: true, session }
      );

      if (!reservedEvent) {
        const existingEvent = await Event.findById(eventId).session(session);
        if (!existingEvent) {
          throw new AppError('Event not found', 404);
        }
        if (existingEvent.date.getTime() <= now.getTime()) {
          throw new AppError('Cannot book a past event', 400);
        }
        const existingActiveBooking = await Booking.findOne({
          user: userId,
          event: eventId,
          status: 'active',
        }).session(session);
        if (existingActiveBooking) {
          throw new AppError('You already have an active booking for this event', 409);
        }
        throw new AppError('No seats available for this event', 409);
      }

      // Unique partial index on { user, event } where status === 'active' guarantees
      // one active booking per user per event. On duplicate key error, transaction rolls
      // back the seat reservation automatically.
      const [createdBooking] = await Booking.create(
        [
          {
            user: userId,
            event: eventId,
            status: 'active',
          },
        ],
        { session }
      );

      result = formatBooking(createdBooking, reservedEvent);
    });
  } catch (err) {
    if (err.code === 11000) {
      throw new AppError('You already have an active booking for this event', 409);
    }
    throw err;
  } finally {
    await session.endSession();
  }

  return result;
};

const getUserBookings = async (userId) => {
  const bookings = await Booking.find({ user: userId })
    .populate('event')
    .sort({ createdAt: -1 });

  return bookings.map((booking) => formatBooking(booking));
};

const cancelBooking = async (bookingId, userId) => {
  const session = await mongoose.startSession();
  let result = null;

  try {
    await session.withTransaction(async () => {
      result = null;
      const booking = await Booking.findById(bookingId).session(session);

      if (!booking) {
        throw new AppError('Booking not found', 404);
      }

      if (booking.user.toString() !== userId.toString()) {
        throw new AppError('You are not authorized to cancel this booking', 403);
      }

      if (booking.status === 'cancelled') {
        throw new AppError('This booking has already been cancelled', 409);
      }

      // Conditional update protects against concurrent double-cancellation requests.
      const cancelledBooking = await Booking.findOneAndUpdate(
        {
          _id: bookingId,
          user: userId,
          status: 'active',
        },
        {
          $set: {
            status: 'cancelled',
            cancelledAt: new Date(),
          },
        },
        { new: true, session }
      );

      if (!cancelledBooking) {
        throw new AppError('This booking has already been cancelled', 409);
      }

      const updatedEvent = await Event.findOneAndUpdate(
        {
          _id: booking.event,
          bookedSeats: { $gt: 0 },
        },
        { $inc: { bookedSeats: -1 } },
        { new: true, session }
      );

      if (!updatedEvent) {
        throw new AppError('Unable to release seat for this event', 409);
      }

      result = formatBooking(cancelledBooking, updatedEvent);
    });
  } finally {
    await session.endSession();
  }

  return result;
};

module.exports = { bookEvent, getUserBookings, cancelBooking };
