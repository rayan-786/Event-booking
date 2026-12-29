import { CalendarIcon } from './ui/Icons';

export default function EmptyState({ icon = null, title, description, action = null }) {
  return (
    <div className="rounded-xl border border-dashed border-neutral-300 bg-white px-6 py-14 text-center">
      <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-neutral-200 bg-neutral-50 text-neutral-500">
        {icon || <CalendarIcon className="h-5 w-5" />}
      </div>
      <h3 className="text-[15px] font-semibold text-[#0A0A0A]">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-neutral-500">
        {description}
      </p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
