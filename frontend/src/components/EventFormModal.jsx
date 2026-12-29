import { useEffect, useState } from 'react';
import { AlertCircleIcon, XIcon } from './ui/Icons';

const toLocalDateTimeInput = (isoDate) => {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
};

export default function EventFormModal({ event = null, isSubmitting = false, onClose, onSubmit }) {
  const isEditing = Boolean(event);
  const [form, setForm] = useState({
    title: '',
    description: '',
    date: '',
    venue: '',
    totalSeats: '',
  });
  const [error, setError] = useState('');

  useEffect(() => {
    if (event) {
      setForm({
        title: event.title || '',
        description: event.description || '',
        date: toLocalDateTimeInput(event.date),
        venue: event.venue || '',
        totalSeats: String(event.totalSeats ?? ''),
      });
    } else {
      setForm({ title: '', description: '', date: '', venue: '', totalSeats: '' });
    }
    setError('');
  }, [event]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSubmitting, onClose]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const title = form.title.trim();
    const description = form.description.trim();
    const venue = form.venue.trim();
    const totalSeatsNum = Number(form.totalSeats);

    if (!title || !description || !form.date || !venue || !form.totalSeats) {
      setError('All fields are required.');
      return;
    }

    const parsedDate = new Date(form.date);
    if (Number.isNaN(parsedDate.getTime())) {
      setError('Please enter a valid date and time.');
      return;
    }

    const dateChanged = !isEditing || toLocalDateTimeInput(event.date) !== form.date;

    if (dateChanged && parsedDate.getTime() <= Date.now()) {
      setError('Event date must be in the future.');
      return;
    }

    if (!Number.isInteger(totalSeatsNum) || totalSeatsNum < 1) {
      setError('Total seats must be a positive integer.');
      return;
    }

    if (isEditing && totalSeatsNum < event.bookedSeats) {
      setError(`Total seats cannot be reduced below currently booked seats (${event.bookedSeats}).`);
      return;
    }

    const payload = {
      title,
      description,
      venue,
      totalSeats: totalSeatsNum,
    };

    if (dateChanged) {
      payload.date = parsedDate.toISOString();
    }

    try {
      await onSubmit(payload);
    } catch (err) {
      setError(err.message || 'Unable to save event.');
    }
  };

  return (
    <div
      className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/40 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div className="animate-scale-in max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-neutral-200 bg-white shadow-elevated">
        <div className="flex items-start justify-between border-b border-neutral-100 px-6 py-4">
          <div>
            <p className="label-micro">{isEditing ? 'Event management' : 'New listing'}</p>
            <h2 id="event-modal-title" className="mt-0.5 text-lg font-semibold text-[#0A0A0A]">
              {isEditing ? 'Edit event' : 'Create event'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-md p-1 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700"
            aria-label="Close modal"
          >
            <XIcon className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5" noValidate>
          {error && (
            <div
              className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50/70 px-3.5 py-2.5 text-[13px] text-rose-700"
              role="alert"
            >
              <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="event-title" className="text-[13px] font-medium text-neutral-800">
                Title
              </label>
              <span className="text-[11px] tabular-nums text-neutral-400">
                {form.title.length}/150
              </span>
            </div>
            <input
              id="event-title"
              name="title"
              type="text"
              maxLength={150}
              value={form.title}
              onChange={handleChange}
              placeholder="e.g., Systems Engineering Summit 2027"
              className="input-field"
              required
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="event-description"
                className="text-[13px] font-medium text-neutral-800"
              >
                Description
              </label>
              <span className="text-[11px] tabular-nums text-neutral-400">
                {form.description.length}/2000
              </span>
            </div>
            <textarea
              id="event-description"
              name="description"
              rows={4}
              maxLength={2000}
              value={form.description}
              onChange={handleChange}
              placeholder="Share the agenda, speakers, and what attendees should expect..."
              className="input-field resize-none"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="event-date" className="mb-1.5 block text-[13px] font-medium text-neutral-800">
                Date &amp; time
              </label>
              <input
                id="event-date"
                name="date"
                type="datetime-local"
                value={form.date}
                onChange={handleChange}
                className="input-field"
                required
              />
            </div>

            <div>
              <label htmlFor="event-seats" className="mb-1.5 block text-[13px] font-medium text-neutral-800">
                Total capacity
              </label>
              <input
                id="event-seats"
                name="totalSeats"
                type="number"
                min={isEditing ? Math.max(1, event.bookedSeats) : 1}
                step={1}
                value={form.totalSeats}
                onChange={handleChange}
                placeholder="e.g., 100"
                className="input-field tabular-nums"
                required
              />
              {isEditing && (
                <p className="mt-1.5 text-[11px] tabular-nums text-neutral-500">
                  Minimum allowed: {Math.max(1, event.bookedSeats)} ({event.bookedSeats} currently
                  booked)
                </p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="event-venue" className="mb-1.5 block text-[13px] font-medium text-neutral-800">
              Venue
            </label>
            <input
              id="event-venue"
              name="venue"
              type="text"
              maxLength={200}
              value={form.venue}
              onChange={handleChange}
              placeholder="e.g., Pier 27 Auditorium, San Francisco"
              className="input-field"
              required
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-neutral-100 pt-4">
            <button type="button" onClick={onClose} className="btn-secondary" disabled={isSubmitting}>
              Cancel
            </button>
            <button type="submit" className="btn-primary px-5" disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : isEditing ? 'Save changes' : 'Publish event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
