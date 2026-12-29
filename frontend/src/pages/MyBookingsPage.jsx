import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { cancelBookingRequest, fetchMyBookingsRequest } from '../services/bookingService';
import { extractErrorMessage } from '../services/api';
import { useToast } from '../hooks/useToast';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import ConfirmModal from '../components/ConfirmModal';

export default function MyBookingsPage() {
  const { showSuccess, showError } = useToast();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bookingToCancel, setBookingToCancel] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchMyBookingsRequest();
      setBookings(res.data.bookings || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load your bookings.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleConfirmCancel = async () => {
    if (!bookingToCancel) return;

    setCancelling(true);
    try {
      const res = await cancelBookingRequest(bookingToCancel.id);
      const updatedBooking = res.data.booking;
      setBookings((prev) =>
        prev.map((item) => (item.id === updatedBooking.id ? updatedBooking : item))
      );
      showSuccess('Booking cancelled. The seat has been released.');
      setBookingToCancel(null);
    } catch (err) {
      showError(extractErrorMessage(err, 'Unable to cancel booking.'));
      loadBookings();
      setBookingToCancel(null);
    } finally {
      setCancelling(false);
    }
  };

  const activeCount = bookings.filter((b) => b.status === 'active').length;
  const cancelledCount = bookings.filter((b) => b.status === 'cancelled').length;

  return (
    <section className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">My Bookings</h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Track your active reservations and cancelled bookings in one place.
          </p>
        </div>

        <div className="flex items-center gap-3 text-sm">
          <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-medium text-emerald-700">
            Active: {activeCount}
          </span>
          <span className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-600">
            Cancelled: {cancelledCount}
          </span>
        </div>
      </div>

      {error && (
        <div className="mb-6 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <span>{error}</span>
          <button type="button" onClick={loadBookings} className="font-semibold underline">
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading your bookings..." />
      ) : bookings.length === 0 ? (
        <EmptyState
          title="No bookings yet"
          description="You haven't reserved any event seats yet. Browse upcoming events to book your spot."
          action={
            <Link to="/" className="btn-primary">
              Browse Events
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const event = booking.event;
            const isActive = booking.status === 'active';
            const formattedEventDate = event?.date
              ? new Date(event.date).toLocaleString(undefined, {
                  weekday: 'short',
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : 'Date unavailable';

            return (
              <article
                key={booking.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-lg font-semibold text-slate-900">
                      {event?.title || 'Event removed'}
                    </h2>
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${
                        isActive
                          ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                          : 'bg-slate-100 text-slate-600 ring-slate-200'
                      }`}
                    >
                      {isActive ? 'Active' : 'Cancelled'}
                    </span>
                    {event?.isPast && (
                      <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-200">
                        Past Event
                      </span>
                    )}
                  </div>

                  <p className="text-sm text-slate-600">
                    {formattedEventDate} &middot; {event?.venue || 'Venue unavailable'}
                  </p>

                  {event && (
                    <p className="text-xs text-slate-500">
                      Current availability:{' '}
                      <span className="font-medium text-slate-700">
                        {event.availableSeats} / {event.totalSeats}
                      </span>{' '}
                      seats available &middot; Booked on{' '}
                      {new Date(booking.createdAt).toLocaleDateString()}
                    </p>
                  )}
                </div>

                {isActive && (
                  <button
                    type="button"
                    onClick={() => setBookingToCancel(booking)}
                    className="btn-danger shrink-0 self-start sm:self-center"
                  >
                    Cancel Booking
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}

      {bookingToCancel && (
        <ConfirmModal
          title="Cancel Booking"
          message={`Are you sure you want to cancel your booking for "${
            bookingToCancel.event?.title || 'this event'
          }"? Your seat will be released immediately and made available to others.`}
          confirmLabel="Yes, Cancel"
          isProcessing={cancelling}
          onConfirm={handleConfirmCancel}
          onCancel={() => setBookingToCancel(null)}
        />
      )}
    </section>
  );
}
