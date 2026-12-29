import { Link } from 'react-router-dom';
import Logo from './ui/Logo';

export default function Footer() {
  return (
    <footer className="border-t border-neutral-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-8 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div className="space-y-1.5">
          <Logo />
          <p className="text-xs text-neutral-500">
            Transactional event booking &amp; real-time seat inventory management.
          </p>
        </div>

        <nav className="flex flex-wrap items-center gap-6 text-[13px] text-neutral-600" aria-label="Footer">
          <Link to="/" className="transition-colors hover:text-[#0A0A0A]">
            Home
          </Link>
          <Link to="/events" className="transition-colors hover:text-[#0A0A0A]">
            Browse Events
          </Link>
          <Link to="/my-bookings" className="transition-colors hover:text-[#0A0A0A]">
            My Bookings
          </Link>
          <span className="text-neutral-300">|</span>
          <span className="text-xs text-neutral-400">
            &copy; {new Date().getFullYear()} EventFlow
          </span>
        </nav>
      </div>
    </footer>
  );
}
