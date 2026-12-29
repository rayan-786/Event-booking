export default function Logo({ compact = false }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="flex h-7 w-7 items-center justify-center rounded-[7px] bg-[#0A0A0A] text-white shadow-xs">
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="4" y="5" width="16" height="14" rx="2.5" stroke="currentColor" strokeWidth="2" />
          <path d="M4 10h16" stroke="currentColor" strokeWidth="2" />
          <circle cx="9.5" cy="14.5" r="1.5" fill="currentColor" />
        </svg>
      </span>
      {!compact && (
        <span className="text-[15px] font-semibold tracking-[-0.02em] text-[#0A0A0A]">
          EventFlow
        </span>
      )}
    </span>
  );
}
