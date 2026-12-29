import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  createEventRequest,
  fetchEventsRequest,
  updateEventRequest,
} from '../services/eventService';
import { extractErrorMessage } from '../services/api';
import { useToast } from '../hooks/useToast';
import { useDebounce } from '../hooks/useDebounce';
import { getDateParts } from '../utils/formatDate';
import Badge from '../components/ui/Badge';
import EmptyState from '../components/EmptyState';
import EventFormModal from '../components/EventFormModal';
import Pagination from '../components/Pagination';
import { TableRowSkeleton } from '../components/ui/Skeleton';
import {
  AlertCircleIcon,
  CalendarIcon,
  EditIcon,
  ExternalLinkIcon,
  PlusIcon,
  SearchIcon,
} from '../components/ui/Icons';

const STATUS_FILTERS = [
  { id: 'all', label: 'All events' },
  { id: 'open', label: 'Open' },
  { id: 'sold-out', label: 'Sold out' },
  { id: 'past', label: 'Past' },
];

export default function AdminDashboardPage() {
  const { showSuccess, showError } = useToast();

  const [events, setEvents] = useState([]);
  const [pagination, setPagination] = useState({
    totalEvents: 0,
    currentPage: 1,
    totalPages: 0,
    limit: 10,
  });
  const [summary, setSummary] = useState({
    totalEvents: 0,
    upcomingCount: 0,
    totalBooked: 0,
    totalCapacity: 0,
  });
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 280);
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadSummary = useCallback(async () => {
    try {
      const res = await fetchEventsRequest({ page: 1, limit: 100, includePast: true });
      const all = res.data?.events || [];
      setSummary({
        totalEvents: res.data?.pagination?.totalEvents ?? all.length,
        upcomingCount: all.filter((ev) => !ev.isPast).length,
        totalBooked: all.reduce((sum, ev) => sum + ev.bookedSeats, 0),
        totalCapacity: all.reduce((sum, ev) => sum + ev.totalSeats, 0),
      });
    } catch {
      // Non-blocking metrics refresh; table error banner reports API failures.
    }
  }, []);

  const loadEvents = useCallback(async (targetPage, query) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchEventsRequest({
        page: targetPage,
        limit: 10,
        search: query,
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
    setPage(1);
  }, [debouncedSearch]);

  useEffect(() => {
    loadEvents(page, debouncedSearch);
  }, [page, debouncedSearch, loadEvents]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const filteredEvents = useMemo(() => {
    if (statusFilter === 'open') {
      return events.filter((ev) => !ev.isPast && ev.availableSeats > 0);
    }
    if (statusFilter === 'sold-out') {
      return events.filter((ev) => !ev.isPast && ev.availableSeats <= 0);
    }
    if (statusFilter === 'past') {
      return events.filter((ev) => ev.isPast);
    }
    return events;
  }, [events, statusFilter]);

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
        showSuccess('Event published successfully.');
      }
      setModalOpen(false);
      setEditingEvent(null);
      await Promise.all([loadEvents(page, debouncedSearch), loadSummary()]);
    } catch (err) {
      const message = extractErrorMessage(err, 'Failed to save event.');
      showError(message);
      throw new Error(message);
    } finally {
      setSaving(false);
    }
  };

  const occupancyRate =
    summary.totalCapacity > 0
      ? Math.round((summary.totalBooked / summary.totalCapacity) * 100)
      : 0;

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-neutral-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="label-micro">Admin console</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-[-0.03em] text-[#0A0A0A]">
            Event Management
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            Publish new events, adjust venue capacity safely, and monitor live seat occupancy.
          </p>
        </div>

        <button type="button" onClick={openCreateModal} className="btn-primary self-start sm:self-auto">
          <PlusIcon className="h-4 w-4" />
          Create event
        </button>
      </div>

      {/* KPI Strip */}
      <div className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-neutral-200 bg-neutral-200 lg:grid-cols-4">
        <div className="bg-white p-5">
          <p className="label-micro">Total events</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-[#0A0A0A]">
            {loading && summary.totalEvents === 0 ? '—' : summary.totalEvents}
          </p>
        </div>
        <div className="bg-white p-5">
          <p className="label-micro">Upcoming</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-[#0A0A0A]">
            {loading && summary.totalEvents === 0 ? '—' : summary.upcomingCount}
          </p>
        </div>
        <div className="bg-white p-5">
          <p className="label-micro">Seats booked</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-[#0A0A0A]">
            {loading && summary.totalEvents === 0 ? (
              '—'
            ) : (
              <>
                {summary.totalBooked}
                <span className="ml-1 text-sm font-normal text-neutral-400">
                  / {summary.totalCapacity}
                </span>
              </>
            )}
          </p>
        </div>
        <div className="bg-white p-5">
          <p className="label-micro">Occupancy rate</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-[#0A0A0A]">
            {loading && summary.totalEvents === 0 ? '—' : `${occupancyRate}%`}
          </p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="mt-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter events by status">
          {STATUS_FILTERS.map((filter) => (
            <button
              key={filter.id}
              type="button"
              role="tab"
              aria-selected={statusFilter === filter.id}
              onClick={() => setStatusFilter(filter.id)}
              className={`rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors ${
                statusFilter === filter.id
                  ? 'bg-[#0A0A0A] text-white'
                  : 'border border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300 hover:text-[#0A0A0A]'
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>

        <div className="relative md:w-72">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <label htmlFor="admin-events-search" className="sr-only">
            Search events
          </label>
          <input
            id="admin-events-search"
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search events by title..."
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
            onClick={() => loadEvents(page, debouncedSearch)}
            className="font-semibold underline underline-offset-2"
          >
            Retry
          </button>
        </div>
      )}

      {/* Table */}
      <div className="mt-5">
        {!loading && filteredEvents.length === 0 ? (
          <EmptyState
            icon={<CalendarIcon className="h-5 w-5" />}
            title={
              debouncedSearch || statusFilter !== 'all'
                ? 'No matching events'
                : 'No events created yet'
            }
            description={
              debouncedSearch || statusFilter !== 'all'
                ? 'Try adjusting your search or status filter to view other events.'
                : 'Publish your first event to start accepting transactional seat reservations.'
            }
            action={
              debouncedSearch || statusFilter !== 'all' ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    setStatusFilter('all');
                  }}
                  className="btn-secondary"
                >
                  Reset filters
                </button>
              ) : (
                <button type="button" onClick={openCreateModal} className="btn-primary">
                  <PlusIcon className="h-4 w-4" />
                  Create event
                </button>
              )
            }
          />
        ) : (
          <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-neutral-200 text-left text-[13px]">
                <thead className="bg-neutral-50/80">
                  <tr>
                    <th className="px-5 py-3 text-[11px] font-medium uppercase tracking-[0.06em] text-neutral-500">
                      Event
                    </th>
                    <th className="px-5 py-3 text-[11px] font-medium uppercase tracking-[0.06em] text-neutral-500">
                      Date
                    </th>
                    <th className="px-5 py-3 text-[11px] font-medium uppercase tracking-[0.06em] text-neutral-500">
                      Venue
                    </th>
                    <th className="px-5 py-3 text-[11px] font-medium uppercase tracking-[0.06em] text-neutral-500">
                      Occupancy
                    </th>
                    <th className="px-5 py-3 text-[11px] font-medium uppercase tracking-[0.06em] text-neutral-500">
                      Status
                    </th>
                    <th className="px-5 py-3 text-right text-[11px] font-medium uppercase tracking-[0.06em] text-neutral-500">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {loading
                    ? [1, 2, 3, 4].map((row) => <TableRowSkeleton key={row} />)
                    : filteredEvents.map((event) => {
                        const parts = getDateParts(event.date);
                        const percent =
                          event.totalSeats > 0
                            ? Math.min(100, Math.round((event.bookedSeats / event.totalSeats) * 100))
                            : 0;
                        const soldOut = event.availableSeats <= 0;

                        return (
                          <tr
                            key={event.id}
                            className="transition-colors hover:bg-neutral-50/70"
                          >
                            <td className="px-5 py-4">
                              <Link
                                to={`/events/${event.id}`}
                                state={{ event }}
                                className="font-semibold text-[#0A0A0A] transition hover:text-neutral-600"
                              >
                                {event.title}
                              </Link>
                              <p className="mt-0.5 max-w-xs truncate text-xs text-neutral-500">
                                {event.description}
                              </p>
                            </td>

                            <td className="whitespace-nowrap px-5 py-4 text-neutral-600">
                              <p className="font-medium text-neutral-800">{parts.short}</p>
                              <p className="text-xs tabular-nums text-neutral-400">{parts.time}</p>
                            </td>

                            <td className="px-5 py-4 text-neutral-600">
                              <span className="line-clamp-1 max-w-[180px]">{event.venue}</span>
                            </td>

                            <td className="whitespace-nowrap px-5 py-4">
                              <div className="w-32">
                                <div className="mb-1 flex items-center justify-between text-xs tabular-nums">
                                  <span className="font-medium text-[#0A0A0A]">
                                    {event.bookedSeats} / {event.totalSeats}
                                  </span>
                                  <span className="text-neutral-400">{percent}%</span>
                                </div>
                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-100">
                                  <div
                                    className={`h-full rounded-full ${
                                      soldOut ? 'bg-rose-500' : 'bg-[#0A0A0A]'
                                    }`}
                                    style={{ width: `${percent}%` }}
                                  />
                                </div>
                              </div>
                            </td>

                            <td className="whitespace-nowrap px-5 py-4">
                              {event.isPast ? (
                                <Badge variant="neutral">Past</Badge>
                              ) : soldOut ? (
                                <Badge variant="danger" dot>
                                  Sold out
                                </Badge>
                              ) : (
                                <Badge variant="success" dot>
                                  Open
                                </Badge>
                              )}
                            </td>

                            <td className="whitespace-nowrap px-5 py-4 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <Link
                                  to={`/events/${event.id}`}
                                  state={{ event }}
                                  className="btn-ghost h-8 w-8 p-0"
                                  title="View public event page"
                                  aria-label={`View ${event.title}`}
                                >
                                  <ExternalLinkIcon className="h-3.5 w-3.5" />
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => openEditModal(event)}
                                  className="btn-secondary h-8 px-2.5 text-xs"
                                >
                                  <EditIcon className="h-3.5 w-3.5" />
                                  Edit
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <Pagination
        currentPage={pagination.currentPage}
        totalPages={pagination.totalPages}
        totalEvents={pagination.totalEvents}
        onPageChange={setPage}
      />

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
