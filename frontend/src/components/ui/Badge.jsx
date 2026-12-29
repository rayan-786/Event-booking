const VARIANTS = {
  neutral: 'border-neutral-200 bg-neutral-50 text-neutral-700',
  success: 'border-emerald-200/80 bg-emerald-50/70 text-emerald-700',
  warning: 'border-amber-200/80 bg-amber-50/70 text-amber-700',
  danger: 'border-rose-200/80 bg-rose-50/70 text-rose-700',
  info: 'border-blue-200/80 bg-blue-50/70 text-blue-700',
  dark: 'border-[#0A0A0A] bg-[#0A0A0A] text-white',
};

const DOTS = {
  neutral: 'bg-neutral-400',
  success: 'bg-emerald-500',
  warning: 'bg-amber-500',
  danger: 'bg-rose-500',
  info: 'bg-blue-500',
  dark: 'bg-white',
};

export default function Badge({ children, variant = 'neutral', dot = false, className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-medium leading-4 ${
        VARIANTS[variant] || VARIANTS.neutral
      } ${className}`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${DOTS[variant] || DOTS.neutral}`} />}
      {children}
    </span>
  );
}
