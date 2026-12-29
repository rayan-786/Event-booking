import { Link } from 'react-router-dom';
import { ArrowLeftIcon } from '../components/ui/Icons';

export default function NotFoundPage() {
  return (
    <section className="mx-auto flex min-h-[calc(100vh-12rem)] max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
      <p className="font-mono text-xs font-medium uppercase tracking-widest text-neutral-400">
        Error 404
      </p>
      <h1 className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-[#0A0A0A] sm:text-4xl">
        Page not found
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-neutral-500">
        The page you are looking for does not exist or may have been moved. Return home or browse
        upcoming events.
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
        <Link to="/" className="btn-primary">
          <ArrowLeftIcon className="h-4 w-4" />
          Back to home
        </Link>
        <Link to="/events" className="btn-secondary">
          Browse events
        </Link>
      </div>
    </section>
  );
}
