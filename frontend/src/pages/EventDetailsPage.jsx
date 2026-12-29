import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { fetchEventByIdRequest } from '../services/eventService';
import { bookEventRequest, fetchMyBookingsRequest } from '../services/bookingService';
import { extractErrorMessage } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { getDateParts, getRelativeTimeLabel } from '../utils/formatDate';
import Badge from '../components/ui/Badge';
import BookingConfirmModal from '../components/BookingConfirmModal';
import EmptyState from '../components/EmptyState';
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  CalendarIcon,
  CheckIcon,
  ClockIcon,
  MapPinIcon,
  ShareIcon,
  ShieldIcon,
  TicketIcon,
} from '../components/ui/Icons';

export default function EventDetailsPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const { showSuccess, showError, showInfo } = useToast();

  const [event, setEvent] = useState(location.state?.event || null);
  const [relatedEvents, setRelatedEvents] = useState([]);
  const [loading, setLoading] = useState(!location.state?.event);
  const [error, setError] = useState('');
  const [isAlreadyBooked, setIsAlreadyBooked] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [booking, setBooking] = useState(false);

  const loadEvent = useCallback(async () => {
    setError('');
    if (!location.state?.event || location.state.event.id !== id) {
      setLoading(true);
    }
    try {
      const { event: loadedEvent, related } = await fetchEventByIdRequest(id);
      setEvent(loadedEvent);
      setRelatedEvents(related);
    } catch (err) {
      setError(extractErrorMessage(err, 'Event could not be found.'));
      setEvent(null);
    } finally {
      setLoading(false);
    }
  }, [id, location.state]);

  const loadBookingStatus = useCallback(async () => {
    if (!isAuthenticated) {
      setIsAlreadyBooked(false);
      return;
    }
    try {
      const res = await fetchMyBookingsRequest();
      const hasActive = (res.data?.bookings || []).some(
        (item) => item.status === 'active' && item.event?.id === id
      );
      setIsAlreadyBooked(hasActive);
    } catch {
      // Backend enforces duplicate prevention regardless of UI state.
    }
  }, [id, isAuthenticated]);

  useEffect(() => {
    loadEvent();
    loadBookingStatus();
  }, [loadEvent, loadBookingStatus]);

  const handleShare = async () => {
    const shareUrl = window.location.href;
    try {
      await navigator.clipboard.writeText(shareUrl);
      showSuccess('Event link copied to clipboard.');
    } catch {
      showInfo('Copy the URL from your browser address bar to share this event.');
    }
  };

  const handleOpenBooking = () => {
    if (!isAuthenticated) {
      showInfo('Sign in to reserve your seat.');
      navigate('/login', { state: { from: location } });
      return;
    }
    setConfirmOpen(true);
  };

  const handleConfirmBooking = async () => {
    if (!event) return;
    setBooking(true);
    try {
      const res = await bookEventRequest(event.id);
      const updatedEvent = res.data?.booking?.event;
      if (updatedEvent) {
        setEvent((prev) => ({ ...prev, ...updatedEvent }));
      }
      setIsAlreadyBooked(true);
      setConfirmOpen(false);
      showSuccess(`Seat confirmed for ${event.title}.`);
    } catch (err) {
      showError(extractErrorMessage(err, 'Unable to complete booking.'));
      setConfirmOpen(false);
      loadEvent();
      loadBookingStatus();
    } finally {
      setBooking(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="skeleton-bar mb-8 h-4 w-32" />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <div className="skeleton-bar h-10 w-3/4" />
            <div className="skeleton-bar h-4 w-1/2" />
            <div className="skeleton-bar mt-6 h-40 w-full rounded-xl" />
          </div>
          <div className="lg:col-span-4">
            <div className="skeleton-bar h-72 w-full rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <EmptyState
          icon={<AlertCircleIcon className="h-5 w-5" />}
          title="Event not found"
          description={error || 'This event may have been removed or the link is invalid.'}
          action={
            <Link to="/events" className="btn-primary">
              <ArrowLeftIcon className="h-4 w-4" />
              Back to events
            </Link>
          }
        />
      </div>
    );
  }

  const parts = getDateParts(event.date);
  const relative = getRelativeTimeLabel(event.date);
  const isSoldOut = event.availableSeats <= 0;
  const lowThreshold = Math.max(3, Math.floor(event.totalSeats * 0.2));
  const isSellingFast = !event.isPast && !isSoldOut && event.availableSeats <= lowThreshold;
  const bookedPercent =
    event.totalSeats > 0 ? Math.min(100, Math.round((event.bookedSeats / event.totalSeats) * 100)) : 0;

  let badgeVariant = 'success';
  let badgeLabel = 'Open for booking';
  if (event.isPast) {
    badgeVariant = 'neutral';
    badgeLabel = 'Past event';
  } else if (isSoldOut) {
    badgeVariant = 'danger';
    badgeLabel = 'Sold out';
  } else if (isSellingFast) {
    badgeVariant = 'warning';
    badgeLabel = 'Selling fast';
  }

  return (
    <div className="animate-fade-in mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Breadcrumb bar */}
      <div className="mb-8 flex items-center justify-between gap-4">
        <Link
          to="/events"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-neutral-600 transition hover:text-[#0A0A0A]"
        >
          <ArrowLeftIcon className="h-3.5 w-3.5" />
          Back to events
        </Link>
        <button type="button" onClick={handleShare} className="btn-secondary h-8 px-3 text-xs">
          <ShareIcon className="h-3.5 w-3.5" />
          Share link
        </button>
      </div>

      {/* Main layout */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left editorial details */}
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={badgeVariant} dot>
                {badgeLabel}
              </Badge>
              {isAlreadyBooked && <Badge variant="info">You have an active reservation</Badge>}
              {relative && !event.isPast && (
                <span className="text-xs font-medium text-neutral-500">{relative}</span>
              )}
            </div>

            <h1 className="mt-4 text-3xl font-semibold leading-tight tracking-[-0.03em] text-[#0A0A0A] sm:text-4xl">
              {event.title}
            </h1>

            <div className="mt-6 grid grid-cols-1 gap-4 border-y border-neutral-100 py-5 sm:grid-cols-2">
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg border border-neutral-200 bg-[#FAFAFA] leading-none">
                  <span className="text-[10px] font-semibold tracking-wider text-neutral-500">
                    {parts.month}
                  </span>
                  <span className="mt-0.5 text-sm font-semibold tabular-nums text-[#0A0A0A]">
                    {parts.day}
                  </span>
                </span>
                <div>
                  <p className="text-[13px] font-semibold text-[#0A0A0A]">{parts.short}</p>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-neutral-500">
                    <ClockIcon className="h-3.5 w-3.5 text-neutral-400" />
                    {parts.weekday}, {parts.time}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-neutral-200 bg-[#FAFAFA] text-neutral-600">
                  <MapPinIcon className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[13px] font-semibold text-[#0A0A0A]">Venue</p>
                  <p className="mt-0.5 text-xs text-neutral-500">{event.venue}</p>
                </div>
              </div>
            </div>

            <div className="mt-6">
              <h2 className="label-micro">About this event</h2>
              <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-neutral-700">
                {event.description}
              </p>
            </div>
          </div>

          {/* Policies card */}
          <div className="rounded-xl border border-neutral-200 bg-white p-6">
            <h2 className="text-sm font-semibold text-[#0A0A0A]">Reservation policies</h2>
            <ul className="mt-3.5 space-y-2.5 text-[13px] text-neutral-600">
              <li className="flex items-start gap-2.5">
                <ShieldIcon className="mt-0.5 h-4 w-4 shrink-0 text-neutral-400" />
                <span>
                  Seats are held atomically using database transactions so confirmed bookings never
                  exceed event capacity.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <TicketIcon className="mt-0.5 h-4 w-4 shrink-0 text-neutral-400" />
                <span>
                  Each account can hold one active reservation per event. Cancelled reservations
                  immediately release the seat and can be rebooked.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CalendarIcon className="mt-0.5 h-4 w-4 shrink-0 text-neutral-400" />
                <span>Bookings automatically close once the event start time has passed.</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Right sticky booking card */}
        <aside className="lg:col-span-4">
          <div className="sticky top-20 rounded-2xl border border-neutral-200 bg-white p-6 shadow-card">
            <p className="label-micro">Live availability</p>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl font-semibold tabular-nums text-[#0A0A0A]">
                {event.availableSeats}
              </span>
              <span className="text-sm text-neutral-500">
                seat{event.availableSeats === 1 ? '' : 's'} remaining
              </span>
            </div>

            <div className="mt-4">
              <div className="mb-1.5 flex items-center justify-between text-xs text-neutral-500">
                <span>Occupancy</span>
                <span className="font-medium tabular-nums text-[#0A0A0A]">
                  {event.bookedSeats} / {event.totalSeats} ({bookedPercent}%)
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-100">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    isSoldOut ? 'bg-rose-500' : isSellingFast ? 'bg-amber-500' : 'bg-[#0A0A0A]'
                  }`}
                  style={{ width: `${bookedPercent}%` }}
                />
              </div>
            </div>

            <div className="mt-6 space-y-2.5">
              {isAlreadyBooked ? (
                <>
                  <div className="flex items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-sm font-medium text-emerald-700">
                    <CheckIcon className="h-4 w-4" />
                    Seat reserved
                  </div>
                  <Link to="/my-bookings" className="btn-secondary w-full py-2.5">
                    Manage in My Bookings
                  </Link>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleOpenBooking}
                  disabled={event.isPast || isSoldOut}
                  className="btn-primary w-full py-2.5"
                >
                  {event.isPast
                    ? 'Event has ended'
                    : isSoldOut
                      ? 'Sold out'
                      : isAuthenticated
                        ? 'Reserve a seat'
                        : 'Sign in to reserve'}
                </button>
              )}
            </div>

            <p className="mt-4 text-center text-xs text-neutral-500">
              {event.isPast
                ? 'This event is no longer accepting bookings.'
                : 'Free cancellation anytime from My Bookings.'}
            </p>
          </div>
        </aside>
      </div>

      {/* Related upcoming events */}
      {relatedEvents.length > 0 && (
        <section className="mt-14 border-t border-neutral-200 pt-10">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[#0A0A0A]">More upcoming events</h2>
            <Link
              to="/events"
              className="inline-flex items-center gap-1 text-[13px] font-medium text-neutral-600 transition hover:text-[#0A0A0A]"
            >
              View all
              <ArrowRightIcon className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {relatedEvents.map((rel) => {
              const relParts = getDateParts(rel.date);
              return (
                <Link
                  key={rel.id}
                  to={`/events/${rel.id}`}
                  state={{ event: rel }}
                  className="flex items-start gap-3.5 rounded-xl border border-neutral-200 bg-white p-4 transition hover:border-neutral-300"
                >
                  <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg border border-neutral-200 bg-[#FAFAFA] leading-none">
                    <span className="text-[10px] font-semibold text-neutral-500">
                      {relParts.month}
                    </span>
                    <span className="mt-0.5 text-sm font-semibold tabular-nums text-[#0A0A0A]">
                      {relParts.day}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#0A0A0A]">{rel.title}</p>
                    <p className="mt-0.5 truncate text-xs text-neutral-500">{rel.venue}</p>
                    <p className="mt-1.5 text-xs font-medium tabular-nums text-neutral-700">
                      {rel.availableSeats <= 0 ? 'Sold out' : `${rel.availableSeats} seats left`}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {confirmOpen && (
        <BookingConfirmModal
          event={event}
          user={user}
          isSubmitting={booking}
          onConfirm={handleConfirmBooking}
          onClose={() => setConfirmOpen(false)}
        />
      )}
    </div>
  );
}
