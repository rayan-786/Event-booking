import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchEventsRequest } from '../services/eventService';
import { bookEventRequest, fetchMyBookingsRequest } from '../services/bookingService';
import { extractErrorMessage } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { useDebounce } from '../hooks/useDebounce';
import EventCard from '../components/EventCard';
import Pagination from '../components/Pagination';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

export default function EventsPage() {
  const { isAuthenticated } = useAuth();
  const { showSuccess, showError, showInfo } = useToast();
  const navigate = useNavigate();

  const [events, setEvents] = useState([]);
  const [pagination, setPagination] = useState({
    totalEvents: 0,
    currentPage: 1,
    totalPages: 0,
    limit: 6,
  });
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 300);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bookingEventId, setBookingEventId] = useState(null);
  const [activeBookedEventIds, setActiveBookedEventIds] = useState(new Set());

  const loadEvents = useCallback(async (targetPage, query) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchEventsRequest({
        page: targetPage,
        limit: 6,
        search: query,
      });
      setEvents(res.data.events || []);
      setPagination(res.data.pagination);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load upcoming events.'));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadActiveBookings = useCallback(async () => {
    if (!isAuthenticated) {
      setActiveBookedEventIds(new Set());
      return;
    }
    try {
      const res = await fetchMyBookingsRequest();
      const ids = new Set(
        (res.data.bookings || [])
          .filter((b) => b.status === 'active' && b.event?.id)
          .map((b) => b.event.id)
      );
      setActiveBookedEventIds(ids);
    } catch {
      // Non-blocking UI hint; backend enforces duplicate booking prevention.
    }
  }, [isAuthenticated]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  useEffect(() => {
    loadEvents(page, debouncedSearch);
  }, [page, debouncedSearch, loadEvents]);

  useEffect(() => {
    loadActiveBookings();
  }, [loadActiveBookings]);

  const handleBook = async (eventId) => {
    if (!isAuthenticated) {
      showInfo('Please log in to book a seat.');
      navigate('/login');
      return;
    }

    setBookingEventId(eventId);
    try {
      const res = await bookEventRequest(eventId);
      const updatedEvent = res.data.booking.event;
      setEvents((prev) =>
        prev.map((ev) => (ev.id === eventId ? { ...ev, ...updatedEvent } : ev))
      );
      setActiveBookedEventIds((prev) => {
        const next = new Set(prev);
        next.add(eventId);
        return next;
      });
      showSuccess('Seat booked successfully! View it in My Bookings.');
    } catch (err) {
      showError(extractErrorMessage(err, 'Unable to book this event.'));
      // Refresh event counts in case seats were taken concurrently.
      loadEvents(page, debouncedSearch);
      loadActiveBookings();
    } finally {
      setBookingEventId(null);
    }
  };

  const handleLoginPrompt = () => {
    showInfo('Log in or create an account to reserve your seat.');
    navigate('/login');
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Upcoming Events</h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Browse live events and reserve your seat instantaneously with real-time availability.
          </p>
        </div>

        <div className="w-full sm:w-80">
          <label htmlFor="event-search" className="sr-only">
            Search events by title
          </label>
          <div className="relative">
            <svg
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z" />
            </svg>
            <input
              id="event-search"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search events by title..."
              className="input-field pl-10"
            />
          </div>
        </div>
      </div>

      {!isAuthenticated && (
        <div className="mb-6 flex flex-col items-start justify-between gap-3 rounded-xl border border-indigo-100 bg-indigo-50/70 px-5 py-4 sm:flex-row sm:items-center">
          <p className="text-sm font-medium text-indigo-900">
            Sign in or register for a free account to book seats and manage your reservations.
          </p>
          <div className="flex items-center gap-2.5">
            <button type="button" onClick={() => navigate('/login')} className="btn-secondary">
              Log in
            </button>
            <button type="button" onClick={() => navigate('/register')} className="btn-primary">
              Get Started
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="mb-6 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => loadEvents(page, debouncedSearch)}
            className="font-semibold underline hover:text-rose-900"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading events..." />
      ) : events.length === 0 ? (
        <EmptyState
          title={debouncedSearch ? 'No matching events found' : 'No upcoming events yet'}
          description={
            debouncedSearch
              ? `We couldn't find any upcoming events matching "${debouncedSearch}". Try a different keyword.`
              : 'Check back soon! New events will appear here once published by an administrator.'
          }
          action={
            debouncedSearch && (
              <button type="button" onClick={() => setSearchInput('')} className="btn-secondary">
                Clear search
              </button>
            )
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                isAuthenticated={isAuthenticated}
                isBooking={bookingEventId === event.id}
                isAlreadyBooked={activeBookedEventIds.has(event.id)}
                onBook={handleBook}
                onLoginPrompt={handleLoginPrompt}
              />
            ))}
          </div>

          <Pagination
            currentPage={pagination.currentPage}
            totalPages={pagination.totalPages}
            totalEvents={pagination.totalEvents}
            onPageChange={setPage}
          />
        </>
      )}
    </section>
  );
}
