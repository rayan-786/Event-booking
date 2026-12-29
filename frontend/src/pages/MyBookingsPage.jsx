import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { cancelBookingRequest, fetchMyBookingsRequest } from '../services/bookingService';
import { extractErrorMessage } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { getDateParts } from '../utils/formatDate';
import Badge from '../components/ui/Badge';
import EmptyState from '../components/EmptyState';
import ConfirmModal from '../components/ConfirmModal';
import { BookingRowSkeleton } from '../components/ui/Skeleton';
import {
  AlertCircleIcon,
  ArrowRightIcon,
  ClockIcon,
  MapPinIcon,
  SearchIcon,
  TicketIcon,
} from '../components/ui/Icons';

const STATUS_TABS = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Active' },
  { id: 'cancelled', label: 'Cancelled' },
];

export default function MyBookingsPage() {
  const { user } = useAuth();
  const { showSuccess, showError } = useToast();

  const [bookings, setBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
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
      showSuccess('Booking cancelled. Seat released back to availability.');
      setBookingToCancel(null);
    } catch (err) {
      showError(extractErrorMessage(err, 'Unable to cancel booking.'));
      loadBookings();
      setBookingToCancel(null);
    } finally {
      setCancelling(false);
    }
  };

  const counts = useMemo(() => {
    const active = bookings.filter((b) => b.status === 'active').length;
    const cancelled = bookings.filter((b) => b.status === 'cancelled').length;
    return { all: bookings.length, active, cancelled };
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bookings.filter((booking) => {
      if (statusFilter !== 'all' && booking.status !== statusFilter) return false;
      if (!q) return true;
      const title = booking.event?.title?.toLowerCase() || '';
      const venue = booking.event?.venue?.toLowerCase() || '';
      return title.includes(q) || venue.includes(q) || booking.id.toLowerCase().includes(q);
    });
  }, [bookings, statusFilter, searchQuery]);

  const firstName = user?.name?.split(' ')[0] || 'there';

  return (
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-neutral-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="label-micro">Dashboard</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-[-0.03em] text-[#0A0A0A]">
            My Bookings
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            Welcome back, {firstName}. Manage your active reservations and booking history.
          </p>
        </div>

        <Link to="/events" className="btn-primary self-start sm:self-auto">
          Browse events
          <ArrowRightIcon className="h-4 w-4" />
        </Link>
      </div>

      {/* Metrics strip */}
      <div className="mt-6 grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-neutral-200 bg-neutral-200 sm:grid-cols-3">
        <div className="bg-white p-5">
          <p className="label-micro">Total bookings</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-[#0A0A0A]">
            {loading ? '—' : counts.all}
          </p>
        </div>
        <div className="bg-white p-5">
          <p className="label-micro">Active reservations</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-emerald-700">
            {loading ? '—' : counts.active}
          </p>
        </div>
        <div className="bg-white p-5">
          <p className="label-micro">Cancelled</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-neutral-500">
            {loading ? '—' : counts.cancelled}
          </p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter bookings by status">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={statusFilter === tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors ${
                statusFilter === tab.id
                  ? 'bg-[#0A0A0A] text-white'
                  : 'border border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300 hover:text-[#0A0A0A]'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[11px] tabular-nums ${
                  statusFilter === tab.id ? 'bg-white/15 text-white' : 'bg-neutral-100 text-neutral-500'
                }`}
              >
                {counts[tab.id]}
              </span>
            </button>
          ))}
        </div>

        <div className="relative sm:w-64">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <label htmlFor="bookings-search" className="sr-only">
            Search bookings
          </label>
          <input
            id="bookings-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by event or ID..."
            className="input-field h-9 py-1.5 pl-9 text-[13px]"
          />
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="mt-6 flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50/70 px-4 py-3 text-[13px] text-rose-700">
          <span className="inline-flex items-center gap-2">
            <AlertCircleIcon className="h-4 w-4 shrink-0" />
            {error}
          </span>
          <button
            type="button"
            onClick={loadBookings}
            className="font-semibold underline underline-offset-2"
          >
            Retry
          </button>
        </div>
      )}

      {/* Bookings list */}
      <div className="mt-5">
        {loading ? (
          <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
            {[1, 2, 3].map((i) => (
              <BookingRowSkeleton key={i} />
            ))}
          </div>
        ) : bookings.length === 0 ? (
          <EmptyState
            icon={<TicketIcon className="h-5 w-5" />}
            title="No bookings yet"
            description="Once you reserve a seat for an upcoming event, it will appear here with instant status tracking."
            action={
              <Link to="/events" className="btn-primary">
                Explore events
              </Link>
            }
          />
        ) : filteredBookings.length === 0 ? (
          <EmptyState
            icon={<SearchIcon className="h-5 w-5" />}
            title="No matching bookings"
            description="No reservations matched your current status filter or search query."
            action={
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('all');
                  setSearchQuery('');
                }}
                className="btn-secondary"
              >
                Reset filters
              </button>
            }
          />
        ) : (
          <div className="animate-fade-in overflow-hidden rounded-xl border border-neutral-200 bg-white">
            {filteredBookings.map((booking) => {
              const event = booking.event;
              const isActive = booking.status === 'active';
              const parts = getDateParts(event?.date);
              const refCode = booking.id.slice(-8).toUpperCase();

              return (
                <article
                  key={booking.id}
                  className="flex flex-col justify-between gap-4 border-b border-neutral-100 px-5 py-4 transition-colors last:border-b-0 hover:bg-neutral-50/50 md:flex-row md:items-center"
                >
                  <div className="flex min-w-0 items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg border border-neutral-200 bg-[#FAFAFA] leading-none">
                      <span className="text-[10px] font-semibold tracking-wider text-neutral-500">
                        {parts.month}
                      </span>
                      <span className="mt-0.5 text-[15px] font-semibold tabular-nums text-[#0A0A0A]">
                        {parts.day}
                      </span>
                    </div>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {event?.id ? (
                          <Link
                            to={`/events/${event.id}`}
                            state={{ event }}
                            className="truncate text-[15px] font-semibold text-[#0A0A0A] transition hover:text-neutral-600"
                          >
                            {event.title}
                          </Link>
                        ) : (
                          <span className="text-[15px] font-semibold text-neutral-500">
                            Event unavailable
                          </span>
                        )}

                        <Badge variant={isActive ? 'success' : 'neutral'} dot>
                          {isActive ? 'Active' : 'Cancelled'}
                        </Badge>
                        {event?.isPast && <Badge variant="warning">Past</Badge>}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-500">
                        <span className="inline-flex items-center gap-1">
                          <ClockIcon className="h-3.5 w-3.5 text-neutral-400" />
                          {parts.shortWithTime}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPinIcon className="h-3.5 w-3.5 text-neutral-400" />
                          {event?.venue || 'Venue unavailable'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-[11px] text-neutral-400">
                        <span className="font-mono text-neutral-500">REF-{refCode}</span>
                        {event && (
                          <>
                            <span>&middot;</span>
                            <span className="tabular-nums">
                              {event.availableSeats} / {event.totalSeats} seats open
                            </span>
                          </>
                        )}
                        <span>&middot;</span>
                        <span>Booked {getDateParts(booking.createdAt).short}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 self-start md:self-center">
                    {event?.id && (
                      <Link
                        to={`/events/${event.id}`}
                        state={{ event }}
                        className="btn-ghost px-3 py-1.5 text-xs"
                      >
                        View event
                      </Link>
                    )}

                    {isActive ? (
                      <button
                        type="button"
                        onClick={() => setBookingToCancel(booking)}
                        className="btn-danger px-3 py-1.5 text-xs"
                      >
                        Cancel
                      </button>
                    ) : (
                      event?.id &&
                      !event.isPast &&
                      event.availableSeats > 0 && (
                        <Link
                          to={`/events/${event.id}`}
                          state={{ event }}
                          className="btn-secondary px-3 py-1.5 text-xs"
                        >
                          Book again
                        </Link>
                      )
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {bookingToCancel && (
        <ConfirmModal
          title="Cancel reservation"
          message={`Are you sure you want to cancel your seat for "${
            bookingToCancel.event?.title || 'this event'
          }"? Your seat will immediately return to live inventory.`}
          confirmLabel="Cancel reservation"
          cancelLabel="Keep seat"
          variant="danger"
          isProcessing={cancelling}
          onConfirm={handleConfirmCancel}
          onCancel={() => setBookingToCancel(null)}
        />
      )}
    </section>
  );
}
