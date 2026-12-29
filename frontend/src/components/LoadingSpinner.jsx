export default function LoadingSpinner({ label = 'Loading...', fullPage = false }) {
  const wrapperClass = fullPage
    ? 'flex min-h-[60vh] flex-col items-center justify-center gap-3'
    : 'flex flex-col items-center justify-center gap-3 py-12';

  return (
    <div className={wrapperClass} role="status" aria-live="polite">
      <div className="h-9 w-9 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />
      <p className="text-sm font-medium text-slate-500">{label}</p>
    </div>
  );
}
