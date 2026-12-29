import { useCallback, useEffect, useState } from 'react';
import { createEventRequest, fetchEventsRequest, updateEventRequest } from '../services/eventService';
import { extractErrorMessage } from '../services/api';
import { useToast } from '../hooks/useToast';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import EventFormModal from '../components/EventFormModal';
import Pagination from '../components/Pagination';

export default function AdminDashboardPage() {
  const { showSuccess, showError } = useToast();

  const [events, setEvents] = useState([]);
  const [pagination, setPagination] = useState({
    totalEvents: 0,
    currentPage: 1,
    totalPages: 0,
    limit: 10,
  });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadEvents = useCallback(async (targetPage) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchEventsRequest({
        page: targetPage,
        limit: 10,
        includePast: true,
      });
      setEvents(res.data.events || []);
      setPagination(res.data.pagination);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load events.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents(page);
  }, [page, loadEvents]);

  const openCreateModal = () => {
    setEditingEvent(null);
    setModalOpen(true);
  };

  const openEditModal = (event) => {
    setEditingEvent(event);
    setModalOpen(true);
  };

  const handleSaveEvent = async (payload) => {
    setSaving(true);
    try {
      if (editingEvent) {
        await updateEventRequest(editingEvent.id, payload);
        showSuccess('Event updated successfully.');
      } else {
        await createEventRequest(payload);
        showSuccess('Event created successfully.');
      }
      setModalOpen(false);
      setEditingEvent(null);
      await loadEvents(page);
    } catch (err) {
      const message = extractErrorMessage(err, 'Failed to save event.');
      showError(message);
      throw new Error(message);
    } finally {
      setSaving(false);
    }
  };

  const totalSeatsAcrossPage = events.reduce((acc, ev) => acc + ev.totalSeats, 0);
  const bookedSeatsAcrossPage = events.reduce((acc, ev) => acc + ev.bookedSeats, 0);

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Admin Dashboard</h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Create new events, update event details, and monitor real-time seat occupancy.
          </p>
        </div>

        <button type="button" onClick={openCreateModal} className="btn-primary self-start sm:self-auto">
          + Create Event
        </button>
      </div>

      {/* Summary metrics */}
      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Total Events</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{pagination.totalEvents}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Seats Listed (This Page)
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{totalSeatsAcrossPage}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Seats Booked (This Page)
          </p>
          <p className="mt-1 text-2xl font-bold text-indigo-600">{bookedSeatsAcrossPage}</p>
        </div>
      </div>

      {error && (
        <div className="mb-6 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <span>{error}</span>
          <button type="button" onClick={() => loadEvents(page)} className="font-semibold underline">
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading events..." />
      ) : events.length === 0 ? (
        <EmptyState
          title="No events created yet"
          description="Create your first event to start accepting bookings."
          action={
            <button type="button" onClick={openCreateModal} className="btn-primary">
              + Create Event
            </button>
          }
        />
      ) : (
        <>
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-6 py-3.5">Event</th>
                    <th className="px-6 py-3.5">Date</th>
                    <th className="px-6 py-3.5">Venue</th>
                    <th className="px-6 py-3.5">Booked / Total</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {events.map((event) => (
                    <tr key={event.id} className="transition hover:bg-slate-50/70">
                      <td className="px-6 py-4">
                        <p className="font-semibold text-slate-900">{event.title}</p>
                        <p className="mt-0.5 max-w-xs truncate text-xs text-slate-500">
                          {event.description}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-slate-600">
                        {new Date(event.date).toLocaleString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="px-6 py-4 text-slate-600">{event.venue}</td>
                      <td className="whitespace-nowrap px-6 py-4">
                        <span className="font-semibold text-slate-900">{event.bookedSeats}</span>
                        <span className="text-slate-400"> / </span>
                        <span className="text-slate-700">{event.totalSeats}</span>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4">
                        {event.isPast ? (
                          <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                            Past
                          </span>
                        ) : event.availableSeats === 0 ? (
                          <span className="inline-flex rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                            Sold Out
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                            Open
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => openEditModal(event)}
                          className="btn-secondary px-3 py-1.5 text-xs"
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <Pagination
            currentPage={pagination.currentPage}
            totalPages={pagination.totalPages}
            totalEvents={pagination.totalEvents}
            onPageChange={setPage}
          />
        </>
      )}

      {modalOpen && (
        <EventFormModal
          event={editingEvent}
          isSubmitting={saving}
          onClose={() => {
            setModalOpen(false);
            setEditingEvent(null);
          }}
          onSubmit={handleSaveEvent}
        />
      )}
    </section>
  );
}
