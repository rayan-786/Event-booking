import api from './api';

export const fetchEventsRequest = async ({ page = 1, limit = 6, search = '', includePast = false }) => {
  const params = { page, limit };
  if (search.trim()) params.search = search.trim();
  if (includePast) params.includePast = 'true';

  const { data } = await api.get('/events', { params });
  return data;
};

export const createEventRequest = async (payload) => {
  const { data } = await api.post('/events', payload);
  return data;
};

export const updateEventRequest = async (id, payload) => {
  const { data } = await api.put(`/events/${id}`, payload);
  return data;
};
