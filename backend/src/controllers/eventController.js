const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const eventService = require('../services/eventService');

const createEvent = asyncHandler(async (req, res) => {
  const event = await eventService.createEvent(req.body, req.user._id);
  return sendSuccess(res, 201, 'Event created successfully', { event });
});

const updateEvent = asyncHandler(async (req, res) => {
  const event = await eventService.updateEvent(req.params.id, req.body);
  return sendSuccess(res, 200, 'Event updated successfully', { event });
});

const listEvents = asyncHandler(async (req, res) => {
  const page = req.query.page || 1;
  const limit = req.query.limit || 10;
  const search = req.query.search || '';
  const includePast = req.query.includePast === 'true';

  const data = await eventService.listEvents({ page, limit, search, includePast });
  return sendSuccess(res, 200, 'Events retrieved successfully', data);
});

module.exports = { createEvent, updateEvent, listEvents };
