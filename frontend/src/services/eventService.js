import api from './api';

export const fetchEventsRequest = async ({ page = 1, limit = 6, search = '', includePast = false }) => {
  const params = { page, limit };
  if (search.trim()) params.search = search.trim();
  if (includePast) params.includePast = 'true';

  const { data } = await api.get('/events', { params });
  return data;
};

// Resolves a single event from the existing public listing endpoint so deep links
// and page refreshes work without altering the backend API contract.
export const fetchEventByIdRequest = async (eventId) => {
  const res = await fetchEventsRequest({ page: 1, limit: 100, includePast: true });
  const events = res.data?.events || [];
  const found = events.find((event) => event.id === eventId);
  if (!found) {
    const error = new Error('Event not found');
    error.response = { status: 404, data: { message: 'Event not found' } };
    throw error;
  }
  return {
    event: found,
    related: events.filter((event) => event.id !== eventId && !event.isPast).slice(0, 3),
  };
};

export const createEventRequest = async (payload) => {
  const { data } = await api.post('/events', payload);
  return data;
};

export const updateEventRequest = async (id, payload) => {
  const { data } = await api.put(`/events/${id}`, payload);
  return data;
};
