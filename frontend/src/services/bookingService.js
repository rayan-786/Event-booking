import api from './api';

export const bookEventRequest = async (eventId) => {
  const { data } = await api.post(`/events/${eventId}/book`);
  return data;
};

export const fetchMyBookingsRequest = async () => {
  const { data } = await api.get('/bookings/my');
  return data;
};

export const cancelBookingRequest = async (bookingId) => {
  const { data } = await api.patch(`/bookings/${bookingId}/cancel`);
  return data;
};
