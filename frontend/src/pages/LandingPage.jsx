import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchEventsRequest } from '../services/eventService';
import { useAuth } from '../hooks/useAuth';
import { getDateParts } from '../utils/formatDate';
import Badge from '../components/ui/Badge';
import {
  ArrowRightIcon,
  BoltIcon,
  CalendarIcon,
  MapPinIcon,
  ShieldIcon,
  TicketIcon,
} from '../components/ui/Icons';

const CAPABILITIES = [
  {
    icon: BoltIcon,
    title: 'Atomic seat reservations',
    description:
      'Every booking executes a conditional update inside a MongoDB transaction. Competing requests for the last seat resolve deterministically with zero overbooking.',
  },
  {
    icon: ShieldIcon,
    title: 'Enforced access control',
    description:
      'Stateless JWT authentication with bcrypt-hashed credentials and backend role verification separates attendee bookings from administrator operations.',
  },
  {
    icon: TicketIcon,
    title: 'Instant cancellation & release',
    description:
      'Attendees can cancel active reservations directly from their dashboard. Seats are released back to live inventory atomically and can be rebooked immediately.',
  },
];

export default function LandingPage() {
  const { isAuthenticated, isAdmin } = useAuth();
  const [previewEvents, setPreviewEvents] = useState([]);
  const [totalUpcoming, setTotalUpcoming] = useState(0);
  const [loadingPreview, setLoadingPreview] = useState(true);

  useEffect(() => {
    let mounted = true;
    const loadPreview = async () => {
      try {
        const res = await fetchEventsRequest({ page: 1, limit: 4 });
        if (mounted) {
          setPreviewEvents(res.data?.events || []);
          setTotalUpcoming(res.data?.pagination?.totalEvents || 0);
        }
      } catch {
        if (mounted) {
          setPreviewEvents([]);
          setTotalUpcoming(0);
        }
      } finally {
        if (mounted) setLoadingPreview(false);
      }
    };
    loadPreview();
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="bg-[#FAFAFA]">
      {/* Hero section */}
      <section className="relative overflow-hidden border-b border-neutral-200 bg-white">
        <div className="subtle-grid-bg pointer-events-none absolute inset-0 opacity-70" />
        <div className="relative mx-auto max-w-6xl px-4 pb-20 pt-16 sm:px-6 sm:pb-24 sm:pt-24 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="animate-fade-up lg:col-span-7">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-[#FAFAFA] px-3 py-1 text-xs font-medium text-neutral-600">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Live transactional booking engine
              </div>

              <h1 className="text-4xl font-semibold leading-[1.08] tracking-[-0.035em] text-[#0A0A0A] sm:text-5xl lg:text-[54px]">
                Event booking built for accuracy at scale.
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-neutral-600 sm:text-[17px]">
                Discover upcoming sessions, reserve seats with real-time availability, and manage
                event capacity from one clean workspace. Never oversell a single seat.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link to="/events" className="btn-primary px-5 py-2.5 text-sm">
                  Browse events
                  <ArrowRightIcon className="h-4 w-4" />
                </Link>
                {isAuthenticated ? (
                  <Link
                    to={isAdmin ? '/admin' : '/my-bookings'}
                    className="btn-secondary px-5 py-2.5 text-sm"
                  >
                    {isAdmin ? 'Open admin console' : 'View my bookings'}
                  </Link>
                ) : (
                  <Link to="/register" className="btn-secondary px-5 py-2.5 text-sm">
                    Create an account
                  </Link>
                )}
              </div>

              <dl className="mt-10 grid max-w-lg grid-cols-3 gap-6 border-t border-neutral-200 pt-6">
                <div>
                  <dt className="label-micro">Upcoming</dt>
                  <dd className="mt-1 text-xl font-semibold tabular-nums text-[#0A0A0A]">
                    {loadingPreview ? '—' : totalUpcoming}
                  </dd>
                </div>
                <div>
                  <dt className="label-micro">Overbooking</dt>
                  <dd className="mt-1 text-xl font-semibold tabular-nums text-[#0A0A0A]">0%</dd>
                </div>
                <div>
                  <dt className="label-micro">Isolation</dt>
                  <dd className="mt-1 text-xl font-semibold text-[#0A0A0A]">ACID</dd>
                </div>
              </dl>
            </div>

            {/* Live upcoming schedule preview */}
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-elevated">
                <div className="flex items-center justify-between border-b border-neutral-100 bg-neutral-50/70 px-5 py-3">
                  <span className="text-xs font-medium text-neutral-700">Upcoming schedule</span>
                  <Link
                    to="/events"
                    className="text-xs font-medium text-neutral-500 transition hover:text-[#0A0A0A]"
                  >
                    View all
                  </Link>
                </div>

                {loadingPreview ? (
                  <div className="divide-y divide-neutral-100 p-2">
                    {[1, 2, 3].map((item) => (
                      <div key={item} className="flex items-center gap-3.5 p-3">
                        <div className="skeleton-bar h-11 w-11 shrink-0 rounded-lg" />
                        <div className="flex-1 space-y-2">
                          <div className="skeleton-bar h-3.5 w-3/4" />
                          <div className="skeleton-bar h-3 w-1/2" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : previewEvents.length === 0 ? (
                  <div className="px-6 py-12 text-center">
                    <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-neutral-200 bg-neutral-50 text-neutral-400">
                      <CalendarIcon className="h-4 w-4" />
                    </div>
                    <p className="text-sm font-medium text-[#0A0A0A]">No upcoming events</p>
                    <p className="mt-1 text-xs text-neutral-500">
                      Events published by an admin will appear here automatically.
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-neutral-100">
                    {previewEvents.map((event) => {
                      const parts = getDateParts(event.date);
                      const soldOut = event.availableSeats <= 0;
                      return (
                        <li key={event.id}>
                          <Link
                            to={`/events/${event.id}`}
                            state={{ event }}
                            className="flex items-center gap-3.5 px-5 py-3.5 transition-colors hover:bg-neutral-50"
                          >
                            <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg border border-neutral-200 bg-[#FAFAFA] leading-none">
                              <span className="text-[10px] font-semibold tracking-wider text-neutral-500">
                                {parts.month}
                              </span>
                              <span className="mt-0.5 text-sm font-semibold tabular-nums text-[#0A0A0A]">
                                {parts.day}
                              </span>
                            </div>

                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[13px] font-medium text-[#0A0A0A]">
                                {event.title}
                              </p>
                              <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-neutral-500">
                                <MapPinIcon className="h-3 w-3 shrink-0" />
                                <span className="truncate">{event.venue}</span>
                              </p>
                            </div>

                            <Badge
                              variant={soldOut ? 'danger' : 'success'}
                              dot
                              className="shrink-0 tabular-nums"
                            >
                              {soldOut ? 'Full' : `${event.availableSeats} left`}
                            </Badge>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities grid */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="max-w-xl">
          <p className="label-micro">Architecture</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-[-0.025em] text-[#0A0A0A] sm:text-3xl">
            Designed for reliability from database to interface.
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-neutral-600">
            Every booking interaction reflects live MongoDB state—no optimistic guesswork, no silent
            double-bookings, and no stale availability counts.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-neutral-200 bg-neutral-200 md:grid-cols-3">
          {CAPABILITIES.map(({ icon: Icon, title, description }) => (
            <div key={title} className="bg-white p-7">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 bg-neutral-50 text-[#0A0A0A]">
                <Icon className="h-4 w-4" />
              </div>
              <h3 className="mt-4 text-[15px] font-semibold text-[#0A0A0A]">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-neutral-600">{description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Clean CTA band */}
      <section className="border-t border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-14 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <h2 className="text-xl font-semibold text-[#0A0A0A] sm:text-2xl">
              Ready to reserve your next seat?
            </h2>
            <p className="mt-1 text-sm text-neutral-600">
              Explore live upcoming events with transparent seat counts and instant confirmation.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link to="/events" className="btn-primary px-5 py-2.5">
              Explore events
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
            {!isAuthenticated && (
              <Link to="/login" className="btn-secondary px-5 py-2.5">
                Sign in
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
