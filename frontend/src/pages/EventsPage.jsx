import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { fetchEventsRequest } from '../services/eventService';
import { bookEventRequest, fetchMyBookingsRequest } from '../services/bookingService';
import { extractErrorMessage } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { useDebounce } from '../hooks/useDebounce';
import EventCard from '../components/EventCard';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';
import BookingConfirmModal from '../components/BookingConfirmModal';
import { EventCardSkeleton } from '../components/ui/Skeleton';
import { AlertCircleIcon, GridIcon, ListIcon, SearchIcon } from '../components/ui/Icons';

const AVAILABILITY_FILTERS = [
  { id: 'all', label: 'All upcoming' },
  { id: 'available', label: 'Available' },
  { id: 'selling-fast', label: 'Selling fast' },
];

export default function EventsPage() {
  const { isAuthenticated, user } = useAuth();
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
  const debouncedSearch = useDebounce(searchInput, 280);
  const [availabilityFilter, setAvailabilityFilter] = useState('all');
  const [viewMode, setViewMode] = useState('grid');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bookingEventId, setBookingEventId] = useState(null);
  const [selectedEventToBook, setSelectedEventToBook] = useState(null);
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
      // Non-blocking UI indicator; backend strictly prevents duplicate bookings.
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

  const filteredEvents = useMemo(() => {
    if (availabilityFilter === 'available') {
      return events.filter((ev) => !ev.isPast && ev.availableSeats > 0);
    }
    if (availabilityFilter === 'selling-fast') {
      return events.filter((ev) => {
        const threshold = Math.max(3, Math.floor(ev.totalSeats * 0.2));
        return !ev.isPast && ev.availableSeats > 0 && ev.availableSeats <= threshold;
      });
    }
    return events;
  }, [events, availabilityFilter]);

  const handleBook = (event) => {
    if (!isAuthenticated) {
      showInfo('Sign in to reserve your seat.');
      navigate('/login');
      return;
    }
    setSelectedEventToBook(event);
  };

  const handleConfirmBook = async () => {
    if (!selectedEventToBook) return;
    const event = selectedEventToBook;
    setBookingEventId(event.id);
    try {
      const res = await bookEventRequest(event.id);
      const updatedEvent = res.data.booking.event;
      setEvents((prev) =>
        prev.map((ev) => (ev.id === event.id ? { ...ev, ...updatedEvent } : ev))
      );
      setActiveBookedEventIds((prev) => {
        const next = new Set(prev);
        next.add(event.id);
        return next;
      });
      setSelectedEventToBook(null);
      showSuccess(`Seat reserved for ${event.title}.`);
    } catch (err) {
      showError(extractErrorMessage(err, 'Unable to book this event.'));
      setSelectedEventToBook(null);
      loadEvents(page, debouncedSearch);
      loadActiveBookings();
    } finally {
      setBookingEventId(null);
    }
  };

  const handleLoginPrompt = () => {
    showInfo('Sign in or register to reserve a seat.');
    navigate('/login');
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Page header */}
      <div className="flex flex-col gap-4 border-b border-neutral-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="label-micro">Discovery</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-[-0.03em] text-[#0A0A0A]">
            Upcoming Events
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            Live seat availability synced directly with transactional bookings.
          </p>
        </div>

        <div className="flex items-center gap-2 text-[13px] text-neutral-500">
          {!loading && (
            <span className="rounded-full border border-neutral-200 bg-white px-3 py-1 font-medium tabular-nums text-neutral-700">
              {pagination.totalEvents} event{pagination.totalEvents === 1 ? '' : 's'}
            </span>
          )}
        </div>
      </div>

      {/* Subtle sign-in prompt bar for guests */}
      {!isAuthenticated && (
        <div className="mt-6 flex flex-col items-start justify-between gap-3 rounded-xl border border-neutral-200 bg-white px-5 py-3.5 sm:flex-row sm:items-center">
          <p className="text-[13px] text-neutral-600">
            Browsing as a guest. Sign in to reserve seats and track your bookings.
          </p>
          <div className="flex shrink-0 items-center gap-2">
            <Link to="/login" className="btn-secondary h-8 px-3 text-xs">
              Sign in
            </Link>
            <Link to="/register" className="btn-primary h-8 px-3 text-xs">
              Create account
            </Link>
          </div>
        </div>
      )}

      {/* Search & filter toolbar */}
      <div className="mt-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter events">
          {AVAILABILITY_FILTERS.map((filter) => (
            <button
              key={filter.id}
              type="button"
              role="tab"
              aria-selected={availabilityFilter === filter.id}
              onClick={() => setAvailabilityFilter(filter.id)}
              className={`rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors ${
                availabilityFilter === filter.id
                  ? 'bg-[#0A0A0A] text-white'
                  : 'border border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300 hover:text-[#0A0A0A]'
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative flex-1 md:w-72">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <label htmlFor="events-search" className="sr-only">
              Search events by title
            </label>
            <input
              id="events-search"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by event title..."
              className="input-field h-9 py-1.5 pl-9 text-[13px]"
            />
          </div>

          <div
            className="inline-flex shrink-0 rounded-lg border border-neutral-200 bg-white p-0.5"
            role="group"
            aria-label="Toggle layout view"
          >
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-pressed={viewMode === 'grid'}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-md transition ${
                viewMode === 'grid'
                  ? 'bg-neutral-100 text-[#0A0A0A]'
                  : 'text-neutral-400 hover:text-neutral-700'
              }`}
              title="Grid view"
            >
              <GridIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-pressed={viewMode === 'list'}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-md transition ${
                viewMode === 'list'
                  ? 'bg-neutral-100 text-[#0A0A0A]'
                  : 'text-neutral-400 hover:text-neutral-700'
              }`}
              title="List view"
            >
              <ListIcon className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="mt-6 flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50/70 px-4 py-3 text-[13px] text-rose-700">
          <span className="inline-flex items-center gap-2">
            <AlertCircleIcon className="h-4 w-4 shrink-0" />
            {error}
          </span>
          <button
            type="button"
            onClick={() => loadEvents(page, debouncedSearch)}
            className="font-semibold underline underline-offset-2 hover:text-rose-900"
          >
            Retry
          </button>
        </div>
      )}

      {/* Content */}
      <div className="mt-6">
        {loading ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <EventCardSkeleton key={idx} />
            ))}
          </div>
        ) : filteredEvents.length === 0 ? (
          <EmptyState
            title={
              debouncedSearch
                ? 'No matching events'
                : availabilityFilter !== 'all'
                  ? 'No events match this filter'
                  : 'No upcoming events yet'
            }
            description={
              debouncedSearch
                ? `No upcoming events found for "${debouncedSearch}". Try a broader search term.`
                : availabilityFilter !== 'all'
                  ? 'Switch back to all upcoming events to see the full schedule.'
                  : 'New events will appear here as soon as an administrator publishes them.'
            }
            action={
              (debouncedSearch || availabilityFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    setAvailabilityFilter('all');
                  }}
                  className="btn-secondary"
                >
                  Reset filters
                </button>
              )
            }
          />
        ) : viewMode === 'list' ? (
          <div className="animate-fade-in overflow-hidden rounded-xl border border-neutral-200 bg-white">
            {filteredEvents.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                viewMode="list"
                isAuthenticated={isAuthenticated}
                isBooking={bookingEventId === event.id}
                isAlreadyBooked={activeBookedEventIds.has(event.id)}
                onBook={handleBook}
                onLoginPrompt={handleLoginPrompt}
              />
            ))}
          </div>
        ) : (
          <div className="animate-fade-in grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredEvents.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                viewMode="grid"
                isAuthenticated={isAuthenticated}
                isBooking={bookingEventId === event.id}
                isAlreadyBooked={activeBookedEventIds.has(event.id)}
                onBook={handleBook}
                onLoginPrompt={handleLoginPrompt}
              />
            ))}
          </div>
        )}
      </div>

      <Pagination
        currentPage={pagination.currentPage}
        totalPages={pagination.totalPages}
        totalEvents={pagination.totalEvents}
        onPageChange={setPage}
      />

      {selectedEventToBook && (
        <BookingConfirmModal
          event={selectedEventToBook}
          user={user}
          isSubmitting={bookingEventId === selectedEventToBook.id}
          onConfirm={handleConfirmBook}
          onClose={() => setSelectedEventToBook(null)}
        />
      )}
    </section>
  );
}
