import { ChevronLeftIcon, ChevronRightIcon } from './ui/Icons';

export default function Pagination({ currentPage, totalPages, totalEvents, onPageChange }) {
  if (totalPages <= 1) return null;

  const pages = Array.from({ length: totalPages }, (_, index) => index + 1);

  return (
    <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-neutral-200 pt-5 sm:flex-row">
      <p className="text-[13px] tabular-nums text-neutral-500">
        Page <span className="font-medium text-[#0A0A0A]">{currentPage}</span> of{' '}
        <span className="font-medium text-[#0A0A0A]">{totalPages}</span>
        <span className="mx-2 text-neutral-300">&middot;</span>
        {totalEvents} total event{totalEvents === 1 ? '' : 's'}
      </p>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
          className="btn-secondary h-8 px-2.5 text-xs"
          aria-label="Previous page"
        >
          <ChevronLeftIcon className="h-3.5 w-3.5" />
          Prev
        </button>

        {pages.map((page) => (
          <button
            key={page}
            type="button"
            onClick={() => onPageChange(page)}
            aria-current={page === currentPage ? 'page' : undefined}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg text-xs font-medium tabular-nums transition-colors ${
              page === currentPage
                ? 'bg-[#0A0A0A] text-white'
                : 'border border-transparent text-neutral-600 hover:border-neutral-200 hover:bg-white hover:text-[#0A0A0A]'
            }`}
          >
            {page}
          </button>
        ))}

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
          className="btn-secondary h-8 px-2.5 text-xs"
          aria-label="Next page"
        >
          Next
          <ChevronRightIcon className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
