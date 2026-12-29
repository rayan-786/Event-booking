import { useEffect } from 'react';
import { getDateParts } from '../utils/formatDate';
import { CalendarIcon, MapPinIcon, ShieldIcon, TicketIcon, XIcon } from './ui/Icons';

export default function BookingConfirmModal({
  event,
  user,
  isSubmitting = false,
  onConfirm,
  onClose,
}) {
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSubmitting, onClose]);

  if (!event) return null;
  const parts = getDateParts(event.date);

  return (
    <div
      className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/40 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-confirm-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div className="animate-scale-in w-full max-w-md overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-elevated">
        <div className="flex items-start justify-between border-b border-neutral-100 px-6 py-4">
          <div>
            <p className="label-micro">Reservation summary</p>
            <h2 id="booking-confirm-title" className="mt-0.5 text-lg font-semibold text-[#0A0A0A]">
              Confirm your seat
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-md p-1 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700"
            aria-label="Close reservation dialog"
          >
            <XIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 px-6 py-5">
          <div className="rounded-xl border border-neutral-200 bg-[#FAFAFA] p-4">
            <h3 className="text-[15px] font-semibold text-[#0A0A0A]">{event.title}</h3>
            <div className="mt-2.5 space-y-1.5 text-[13px] text-neutral-600">
              <p className="flex items-center gap-2">
                <CalendarIcon className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
                <span>{parts.shortWithTime}</span>
              </p>
              <p className="flex items-center gap-2">
                <MapPinIcon className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
                <span>{event.venue}</span>
              </p>
            </div>
          </div>

          <dl className="divide-y divide-neutral-100 rounded-xl border border-neutral-200 text-[13px]">
            <div className="flex items-center justify-between px-4 py-2.5">
              <dt className="text-neutral-500">Attendee</dt>
              <dd className="font-medium text-[#0A0A0A]">{user?.name || 'Authenticated user'}</dd>
            </div>
            <div className="flex items-center justify-between px-4 py-2.5">
              <dt className="text-neutral-500">Quantity</dt>
              <dd className="inline-flex items-center gap-1.5 font-medium tabular-nums text-[#0A0A0A]">
                <TicketIcon className="h-3.5 w-3.5 text-neutral-400" />1 seat
              </dd>
            </div>
            <div className="flex items-center justify-between px-4 py-2.5">
              <dt className="text-neutral-500">Remaining after booking</dt>
              <dd className="font-medium tabular-nums text-[#0A0A0A]">
                {Math.max(0, event.availableSeats - 1)} / {event.totalSeats}
              </dd>
            </div>
          </dl>

          <p className="flex items-start gap-2 rounded-lg bg-neutral-50 px-3 py-2.5 text-xs leading-relaxed text-neutral-600">
            <ShieldIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neutral-500" />
            <span>
              Your seat is reserved atomically in a single transaction. You can cancel anytime from
              My Bookings to release the seat.
            </span>
          </p>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-neutral-100 bg-neutral-50/60 px-6 py-3.5">
          <button type="button" onClick={onClose} disabled={isSubmitting} className="btn-secondary">
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className="btn-primary px-5"
          >
            {isSubmitting ? 'Reserving...' : 'Confirm reservation'}
          </button>
        </div>
      </div>
    </div>
  );
}
