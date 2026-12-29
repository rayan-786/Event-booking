import { Link } from 'react-router-dom';
import { getDateParts, getRelativeTimeLabel } from '../utils/formatDate';
import Badge from './ui/Badge';
import { ArrowRightIcon, CheckIcon, ClockIcon, MapPinIcon } from './ui/Icons';

export default function EventCard({
  event,
  viewMode = 'grid',
  isAuthenticated,
  isBooking,
  isAlreadyBooked,
  onBook,
  onLoginPrompt,
}) {
  const parts = getDateParts(event.date);
  const relative = getRelativeTimeLabel(event.date);
  const isSoldOut = event.availableSeats <= 0;
  const lowThreshold = Math.max(3, Math.floor(event.totalSeats * 0.2));
  const isSellingFast = !event.isPast && !isSoldOut && event.availableSeats <= lowThreshold;
  const bookedPercent =
    event.totalSeats > 0 ? Math.min(100, Math.round((event.bookedSeats / event.totalSeats) * 100)) : 0;

  let statusVariant = 'success';
  let statusLabel = `${event.availableSeats} open`;
  if (event.isPast) {
    statusVariant = 'neutral';
    statusLabel = 'Ended';
  } else if (isSoldOut) {
    statusVariant = 'danger';
    statusLabel = 'Sold out';
  } else if (isSellingFast) {
    statusVariant = 'warning';
    statusLabel = `${event.availableSeats} left`;
  }

  const renderPrimaryAction = (fullWidth = false) => {
    const widthClass = fullWidth ? 'flex-1' : 'min-w-[110px]';

    if (!isAuthenticated) {
      return (
        <button
          type="button"
          onClick={onLoginPrompt}
          disabled={event.isPast || isSoldOut}
          className={`btn-secondary px-3.5 py-2 text-[13px] ${widthClass}`}
        >
          {event.isPast ? 'Ended' : isSoldOut ? 'Sold out' : 'Sign in to book'}
        </button>
      );
    }

    if (isAlreadyBooked) {
      return (
        <span
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3.5 py-2 text-[13px] font-medium text-emerald-700 ${widthClass}`}
        >
          <CheckIcon className="h-3.5 w-3.5" />
          Booked
        </span>
      );
    }

    return (
      <button
        type="button"
        onClick={() => onBook(event)}
        disabled={event.isPast || isSoldOut || isBooking}
        className={`btn-primary px-3.5 py-2 text-[13px] ${widthClass}`}
      >
        {isBooking ? 'Booking...' : event.isPast ? 'Ended' : isSoldOut ? 'Sold out' : 'Reserve seat'}
      </button>
    );
  };

  if (viewMode === 'list') {
    return (
      <article className="group flex flex-col justify-between gap-4 border-b border-neutral-200 bg-white px-5 py-4 transition-colors last:border-b-0 hover:bg-neutral-50/60 md:flex-row md:items-center">
        <div className="flex min-w-0 items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg border border-neutral-200 bg-[#FAFAFA] leading-none">
            <span className="text-[10px] font-semibold tracking-wider text-neutral-500">
              {parts.month}
            </span>
            <span className="mt-0.5 text-[15px] font-semibold tabular-nums text-[#0A0A0A]">
              {parts.day}
            </span>
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={`/events/${event.id}`}
                state={{ event }}
                className="truncate text-[15px] font-semibold text-[#0A0A0A] transition-colors hover:text-neutral-600"
              >
                {event.title}
              </Link>
              <Badge variant={statusVariant} dot className="tabular-nums">
                {statusLabel}
              </Badge>
              {isAlreadyBooked && <Badge variant="info">Reserved</Badge>}
            </div>

            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-500">
              <span className="inline-flex items-center gap-1">
                <ClockIcon className="h-3.5 w-3.5 text-neutral-400" />
                {parts.weekday}, {parts.time}
              </span>
              <span className="inline-flex items-center gap-1 truncate">
                <MapPinIcon className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
                <span className="truncate">{event.venue}</span>
              </span>
              <span className="tabular-nums text-neutral-400">
                {event.bookedSeats} / {event.totalSeats} booked
              </span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 self-start md:self-center">
          <Link
            to={`/events/${event.id}`}
            state={{ event }}
            className="btn-ghost px-3 py-2 text-[13px]"
          >
            Details
            <ArrowRightIcon className="h-3.5 w-3.5" />
          </Link>
          {renderPrimaryAction(false)}
        </div>
      </article>
    );
  }

  return (
    <article className="group flex h-full flex-col rounded-xl border border-neutral-200 bg-white p-5 shadow-xs transition-all duration-150 hover:border-neutral-300">
      <div className="flex items-start justify-between gap-3">
        <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg border border-neutral-200 bg-[#FAFAFA] leading-none">
          <span className="text-[10px] font-semibold tracking-wider text-neutral-500">
            {parts.month}
          </span>
          <span className="mt-0.5 text-[15px] font-semibold tabular-nums text-[#0A0A0A]">
            {parts.day}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-1.5">
          {isAlreadyBooked && <Badge variant="info">Reserved</Badge>}
          <Badge variant={statusVariant} dot className="tabular-nums">
            {statusLabel}
          </Badge>
        </div>
      </div>

      <div className="mt-4 flex-1">
        <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.05em] text-neutral-400">
          <span>{parts.weekday}</span>
          <span>&middot;</span>
          <span className="tabular-nums">{parts.time}</span>
          {relative && !event.isPast && (
            <>
              <span>&middot;</span>
              <span className="text-neutral-500">{relative}</span>
            </>
          )}
        </div>

        <Link
          to={`/events/${event.id}`}
          state={{ event }}
          className="mt-1.5 block text-[16px] font-semibold leading-snug text-[#0A0A0A] transition-colors group-hover:text-neutral-700"
        >
          {event.title}
        </Link>

        <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-neutral-500">
          {event.description}
        </p>
      </div>

      <div className="mt-5 space-y-3 border-t border-neutral-100 pt-4">
        <p className="flex items-center gap-1.5 truncate text-[13px] text-neutral-600">
          <MapPinIcon className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
          <span className="truncate">{event.venue}</span>
        </p>

        <div>
          <div className="mb-1.5 flex items-center justify-between text-[12px]">
            <span className="text-neutral-500">Capacity</span>
            <span className="font-medium tabular-nums text-[#0A0A0A]">
              {event.availableSeats} / {event.totalSeats} left
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-100">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                isSoldOut ? 'bg-rose-500' : isSellingFast ? 'bg-amber-500' : 'bg-[#0A0A0A]'
              }`}
              style={{ width: `${bookedPercent}%` }}
            />
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2">
        {renderPrimaryAction(true)}
        <Link
          to={`/events/${event.id}`}
          state={{ event }}
          className="btn-secondary px-3 py-2 text-[13px]"
          aria-label={`View details for ${event.title}`}
        >
          Details
        </Link>
      </div>
    </article>
  );
}
