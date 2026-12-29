import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import Logo from './ui/Logo';
import { LogOutIcon, MenuIcon, XIcon } from './ui/Icons';

export default function Navbar() {
  const { isAuthenticated, isAdmin, user, logout } = useAuth();
  const { showInfo } = useToast();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    showInfo('Signed out successfully.');
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `relative rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors duration-150 ${
      isActive
        ? 'bg-neutral-100 text-[#0A0A0A]'
        : 'text-neutral-600 hover:bg-neutral-100/70 hover:text-[#0A0A0A]'
    }`;

  const mobileLinkClass = ({ isActive }) =>
    `block rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-neutral-100 text-[#0A0A0A]'
        : 'text-neutral-600 hover:bg-neutral-50 hover:text-[#0A0A0A]'
    }`;

  const userInitials = (user?.name || 'U')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 border-b border-neutral-200/80 bg-[#FAFAFA]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-7">
          <Link to="/" onClick={() => setMobileOpen(false)} className="shrink-0 focus-visible:outline-none">
            <Logo />
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/events" className={navLinkClass}>
              Events
            </NavLink>
            {isAuthenticated && (
              <NavLink to="/my-bookings" className={navLinkClass}>
                My Bookings
              </NavLink>
            )}
            {isAdmin && (
              <NavLink to="/admin" className={navLinkClass}>
                Admin
              </NavLink>
            )}
          </nav>
        </div>

        <div className="hidden items-center gap-2.5 md:flex">
          {isAuthenticated ? (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2.5 border-r border-neutral-200 pr-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-full border border-neutral-200 bg-white text-[11px] font-semibold text-neutral-700">
                  {userInitials}
                </span>
                <div className="leading-none">
                  <p className="text-[13px] font-medium text-[#0A0A0A]">{user?.name}</p>
                  <p className="mt-0.5 text-[11px] capitalize text-neutral-500">{user?.role}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="btn-ghost px-2.5 py-1.5 text-[13px]"
                title="Sign out"
              >
                <LogOutIcon className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>
          ) : (
            <>
              <Link to="/login" className="btn-ghost text-[13px]">
                Sign in
              </Link>
              <Link to="/register" className="btn-primary px-3.5 py-1.5 text-[13px]">
                Get started
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-700 transition hover:bg-neutral-50 md:hidden"
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <XIcon className="h-4 w-4" /> : <MenuIcon className="h-4 w-4" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="animate-fade-in border-t border-neutral-200 bg-white px-4 py-3 md:hidden">
          <nav className="space-y-1" aria-label="Mobile navigation">
            <NavLink to="/" end className={mobileLinkClass} onClick={() => setMobileOpen(false)}>
              Home
            </NavLink>
            <NavLink to="/events" className={mobileLinkClass} onClick={() => setMobileOpen(false)}>
              Events
            </NavLink>
            {isAuthenticated && (
              <NavLink
                to="/my-bookings"
                className={mobileLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                My Bookings
              </NavLink>
            )}
            {isAdmin && (
              <NavLink to="/admin" className={mobileLinkClass} onClick={() => setMobileOpen(false)}>
                Admin Dashboard
              </NavLink>
            )}
          </nav>

          <div className="mt-3 border-t border-neutral-100 pt-3">
            {isAuthenticated ? (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-200 bg-neutral-50 text-xs font-semibold text-neutral-700">
                    {userInitials}
                  </span>
                  <div className="leading-tight">
                    <p className="text-sm font-medium text-[#0A0A0A]">{user?.name}</p>
                    <p className="text-xs capitalize text-neutral-500">{user?.role}</p>
                  </div>
                </div>
                <button type="button" onClick={handleLogout} className="btn-secondary px-3 py-1.5 text-xs">
                  Sign out
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="btn-secondary w-full"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="btn-primary w-full"
                >
                  Get started
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
