const Event = require('../models/Event');
const AppError = require('../utils/AppError');
const escapeRegex = require('../utils/escapeRegex');

const formatEvent = (eventDoc) => {
  const event = typeof eventDoc.toObject === 'function' ? eventDoc.toObject() : eventDoc;
  const availableSeats = Math.max(0, event.totalSeats - event.bookedSeats);
  const isPast = new Date(event.date).getTime() <= Date.now();

  return {
    id: event._id.toString(),
    title: event.title,
    description: event.description,
    date: event.date,
    venue: event.venue,
    totalSeats: event.totalSeats,
    bookedSeats: event.bookedSeats,
    availableSeats,
    isPast,
    createdAt: event.createdAt,
    updatedAt: event.updatedAt,
  };
};

const createEvent = async ({ title, description, date, venue, totalSeats }, adminId) => {
  const event = await Event.create({
    title: title.trim(),
    description: description.trim(),
    date: new Date(date),
    venue: venue.trim(),
    totalSeats: Number(totalSeats),
    bookedSeats: 0,
    createdBy: adminId || null,
  });

  return formatEvent(event);
};

const updateEvent = async (eventId, payload) => {
  const updates = {};

  if (payload.title !== undefined) updates.title = payload.title.trim();
  if (payload.description !== undefined) updates.description = payload.description.trim();
  if (payload.date !== undefined) updates.date = new Date(payload.date);
  if (payload.venue !== undefined) updates.venue = payload.venue.trim();
  if (payload.totalSeats !== undefined) updates.totalSeats = Number(payload.totalSeats);

  if (Object.keys(updates).length === 0) {
    throw new AppError('At least one valid field must be provided for update', 400);
  }

  const filter = { _id: eventId };
  if (updates.totalSeats !== undefined) {
    // Enforce bookedSeats <= totalSeats atomically to avoid races with concurrent bookings.
    filter.bookedSeats = { $lte: updates.totalSeats };
  }

  const updatedEvent = await Event.findOneAndUpdate(
    filter,
    { $set: updates },
    { new: true, runValidators: false }
  );

  if (!updatedEvent) {
    const existingEvent = await Event.findById(eventId);
    if (!existingEvent) {
      throw new AppError('Event not found', 404);
    }
    if (updates.totalSeats !== undefined && updates.totalSeats < existingEvent.bookedSeats) {
      throw new AppError(
        `Total seats cannot be reduced below currently booked seats (${existingEvent.bookedSeats})`,
        409
      );
    }
    throw new AppError('Unable to update event due to a concurrent change', 409);
  }

  return formatEvent(updatedEvent);
};

const listEvents = async ({ page = 1, limit = 10, search = '', includePast = false }) => {
  const filter = {};

  if (!includePast) {
    filter.date = { $gt: new Date() };
  }

  if (search && search.trim()) {
    filter.title = { $regex: escapeRegex(search.trim()), $options: 'i' };
  }

  const skip = (page - 1) * limit;

  const [events, totalEvents] = await Promise.all([
    Event.find(filter).sort({ date: 1, createdAt: -1 }).skip(skip).limit(limit),
    Event.countDocuments(filter),
  ]);

  const totalPages = totalEvents === 0 ? 0 : Math.ceil(totalEvents / limit);

  return {
    events: events.map(formatEvent),
    pagination: {
      totalEvents,
      currentPage: page,
      totalPages,
      limit,
    },
  };
};

module.exports = { createEvent, updateEvent, listEvents, formatEvent };
