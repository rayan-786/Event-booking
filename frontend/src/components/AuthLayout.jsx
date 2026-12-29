import { Link } from 'react-router-dom';
import { BoltIcon, ShieldIcon, TicketIcon } from './ui/Icons';

const HIGHLIGHTS = [
  {
    icon: BoltIcon,
    title: 'Transactional seat holds',
    detail: 'Atomic MongoDB updates ensure every confirmation reflects real availability.',
  },
  {
    icon: TicketIcon,
    title: 'Self-service cancellations',
    detail: 'Cancel active bookings anytime and release the seat immediately.',
  },
  {
    icon: ShieldIcon,
    title: 'Protected sessions',
    detail: 'JWT authentication paired with bcrypt-hashed credentials.',
  },
];

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-3.5rem)] max-w-6xl items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="animate-fade-up grid w-full max-w-4xl grid-cols-1 overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-elevated lg:grid-cols-12">
        {/* Left editorial panel */}
        <aside className="relative hidden flex-col justify-between bg-[#0A0A0A] p-9 text-white lg:col-span-5 lg:flex">
          <div>
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-xs font-medium text-neutral-400 transition hover:text-white"
            >
              <span>EventFlow Platform</span>
            </Link>
            <h2 className="mt-6 text-2xl font-semibold leading-snug tracking-[-0.025em] text-white">
              Reliable seat booking without the race conditions.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-neutral-400">
              Sign in to manage upcoming reservations, view live seat counts, and track booking
              history in one workspace.
            </p>
          </div>

          <ul className="mt-10 space-y-5 border-t border-neutral-800 pt-7">
            {HIGHLIGHTS.map(({ icon: Icon, title: itemTitle, detail }) => (
              <li key={itemTitle} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-neutral-800 bg-neutral-900 text-neutral-200">
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <div>
                  <p className="text-[13px] font-medium text-white">{itemTitle}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-neutral-400">{detail}</p>
                </div>
              </li>
            ))}
          </ul>
        </aside>

        {/* Right form panel */}
        <div className="p-7 sm:p-10 lg:col-span-7">
          <div className="mb-7">
            <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[#0A0A0A]">{title}</h1>
            <p className="mt-1.5 text-sm text-neutral-500">{subtitle}</p>
          </div>

          {children}

          {footer && (
            <div className="mt-7 border-t border-neutral-100 pt-5 text-center text-[13px] text-neutral-600">
              {footer}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
