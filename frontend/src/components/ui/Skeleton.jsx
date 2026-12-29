export function EventCardSkeleton() {
  return (
    <div className="rounded-xl border border-neutral-200 bg-white p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="skeleton-bar h-12 w-12 rounded-lg" />
        <div className="skeleton-bar h-5 w-20 rounded-full" />
      </div>
      <div className="skeleton-bar mt-4 h-5 w-3/4" />
      <div className="skeleton-bar mt-2.5 h-3.5 w-full" />
      <div className="skeleton-bar mt-1.5 h-3.5 w-5/6" />
      <div className="mt-5 space-y-2 border-t border-neutral-100 pt-4">
        <div className="skeleton-bar h-3.5 w-2/3" />
        <div className="skeleton-bar h-1.5 w-full rounded-full" />
      </div>
      <div className="mt-4 flex gap-2">
        <div className="skeleton-bar h-9 flex-1 rounded-lg" />
        <div className="skeleton-bar h-9 w-24 rounded-lg" />
      </div>
    </div>
  );
}

export function BookingRowSkeleton() {
  return (
    <div className="flex flex-col justify-between gap-4 border-b border-neutral-100 px-5 py-4 last:border-b-0 sm:flex-row sm:items-center">
      <div className="flex items-start gap-4">
        <div className="skeleton-bar h-12 w-12 shrink-0 rounded-lg" />
        <div className="space-y-2">
          <div className="skeleton-bar h-4 w-52" />
          <div className="skeleton-bar h-3 w-64" />
          <div className="skeleton-bar h-3 w-40" />
        </div>
      </div>
      <div className="skeleton-bar h-8 w-28 rounded-lg" />
    </div>
  );
}

export function TableRowSkeleton() {
  return (
    <tr className="border-b border-neutral-100 last:border-b-0">
      <td className="px-5 py-4">
        <div className="skeleton-bar h-4 w-44" />
        <div className="skeleton-bar mt-1.5 h-3 w-56" />
      </td>
      <td className="px-5 py-4"><div className="skeleton-bar h-3.5 w-28" /></td>
      <td className="px-5 py-4"><div className="skeleton-bar h-3.5 w-32" /></td>
      <td className="px-5 py-4"><div className="skeleton-bar h-3.5 w-20" /></td>
      <td className="px-5 py-4"><div className="skeleton-bar h-5 w-16 rounded-full" /></td>
      <td className="px-5 py-4 text-right"><div className="skeleton-bar ml-auto h-8 w-16 rounded-lg" /></td>
    </tr>
  );
}
