import { useEffect, useState } from 'react';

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

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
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

    const dateChanged =
      !isEditing || toLocalDateTimeInput(event.date) !== form.date;

    if (dateChanged && parsedDate.getTime() <= Date.now()) {
      setError('Event date must be in the future.');
      return;
    }

    if (!Number.isInteger(totalSeatsNum) || totalSeatsNum < 1) {
      setError('Total seats must be a positive integer.');
      return;
    }

    if (isEditing && totalSeatsNum < event.bookedSeats) {
      setError(`Total seats cannot be less than currently booked seats (${event.bookedSeats}).`);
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
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 id="event-modal-title" className="text-xl font-bold text-slate-900">
            {isEditing ? 'Edit Event' : 'Create New Event'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="event-title" className="mb-1 block text-sm font-medium text-slate-700">
              Event Title
            </label>
            <input
              id="event-title"
              name="title"
              type="text"
              value={form.title}
              onChange={handleChange}
              placeholder="e.g., Global Tech Summit 2027"
              className="input-field"
              required
            />
          </div>

          <div>
            <label htmlFor="event-description" className="mb-1 block text-sm font-medium text-slate-700">
              Description
            </label>
            <textarea
              id="event-description"
              name="description"
              rows={3}
              value={form.description}
              onChange={handleChange}
              placeholder="Describe the agenda, speakers, and highlights..."
              className="input-field resize-none"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="event-date" className="mb-1 block text-sm font-medium text-slate-700">
                Date &amp; Time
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
              <label htmlFor="event-seats" className="mb-1 block text-sm font-medium text-slate-700">
                Total Seats
              </label>
              <input
                id="event-seats"
                name="totalSeats"
                type="number"
                min={isEditing ? Math.max(1, event.bookedSeats) : 1}
                step={1}
                value={form.totalSeats}
                onChange={handleChange}
                placeholder="e.g., 50"
                className="input-field"
                required
              />
              {isEditing && (
                <p className="mt-1 text-xs text-slate-500">
                  Currently booked: <span className="font-semibold">{event.bookedSeats}</span>
                </p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="event-venue" className="mb-1 block text-sm font-medium text-slate-700">
              Venue
            </label>
            <input
              id="event-venue"
              name="venue"
              type="text"
              value={form.venue}
              onChange={handleChange}
              placeholder="e.g., Grand Hall, San Francisco"
              className="input-field"
              required
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3">
            <button type="button" onClick={onClose} className="btn-secondary" disabled={isSubmitting}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
