export default function EventCard({ event, isAuthenticated, isBooking, isAlreadyBooked, onBook, onLoginPrompt }) {
  const formattedDate = new Date(event.date).toLocaleString(undefined, {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const seatRatio = event.totalSeats > 0 ? Math.min(100, (event.availableSeats / event.totalSeats) * 100) : 0;
  const isSoldOut = event.availableSeats <= 0;

  let badgeClass = 'bg-emerald-50 text-emerald-700 ring-emerald-200';
  let badgeLabel = `${event.availableSeats} seat${event.availableSeats === 1 ? '' : 's'} left`;

  if (event.isPast) {
    badgeClass = 'bg-slate-100 text-slate-600 ring-slate-200';
    badgeLabel = 'Past Event';
  } else if (isSoldOut) {
    badgeClass = 'bg-rose-50 text-rose-700 ring-rose-200';
    badgeLabel = 'Sold Out';
  } else if (event.availableSeats <= Math.max(3, Math.floor(event.totalSeats * 0.2))) {
    badgeClass = 'bg-amber-50 text-amber-700 ring-amber-200';
  }

  return (
    <article className="flex h-full flex-col rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-indigo-200 hover:shadow-md">
      <div className="mb-3 flex items-start justify-between gap-3">
        <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${badgeClass}`}>
          {badgeLabel}
        </span>
        {isAlreadyBooked && (
          <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200">
            Booked
          </span>
        )}
      </div>

      <h3 className="text-lg font-semibold leading-snug text-slate-900">{event.title}</h3>
      <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-slate-600">
        {event.description}
      </p>

      <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm text-slate-600">
        <div className="flex items-center gap-2">
          <svg className="h-4 w-4 shrink-0 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
          <span>{formattedDate}</span>
        </div>

        <div className="flex items-center gap-2">
          <svg className="h-4 w-4 shrink-0 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
            />
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <span className="truncate">{event.venue}</span>
        </div>

        <div className="pt-1">
          <div className="mb-1 flex items-center justify-between text-xs text-slate-500">
            <span>Seat availability</span>
            <span className="font-medium text-slate-700">
              {event.availableSeats} / {event.totalSeats}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all ${
                isSoldOut ? 'bg-rose-400' : 'bg-indigo-600'
              }`}
              style={{ width: `${seatRatio}%` }}
            />
          </div>
        </div>
      </div>

      <div className="mt-5">
        {!isAuthenticated ? (
          <button
            type="button"
            onClick={onLoginPrompt}
            disabled={event.isPast || isSoldOut}
            className="btn-secondary w-full"
          >
            {event.isPast ? 'Event Ended' : isSoldOut ? 'Sold Out' : 'Log in to Book'}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onBook(event.id)}
            disabled={event.isPast || isSoldOut || isAlreadyBooked || isBooking}
            className="btn-primary w-full"
          >
            {isBooking
              ? 'Booking...'
              : event.isPast
                ? 'Event Ended'
                : isAlreadyBooked
                  ? 'Already Booked'
                  : isSoldOut
                    ? 'Sold Out'
                    : 'Book Seat'}
          </button>
        )}
      </div>
    </article>
  );
}
