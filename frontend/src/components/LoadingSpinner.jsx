export default function LoadingSpinner({ label = 'Loading...', fullPage = false }) {
  const wrapperClass = fullPage
    ? 'flex min-h-[60vh] flex-col items-center justify-center gap-3'
    : 'flex flex-col items-center justify-center gap-3 py-12';

  return (
    <div className={wrapperClass} role="status" aria-live="polite">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-neutral-200 border-t-[#0A0A0A]" />
      <p className="text-[13px] font-medium text-neutral-500">{label}</p>
    </div>
  );
}
