import { useToast } from '../hooks/useToast';
import { AlertCircleIcon, CheckCircleIcon, XIcon } from './ui/Icons';

const STYLES = {
  success: {
    container: 'border-emerald-200 bg-white text-[#0A0A0A]',
    icon: 'text-emerald-600',
  },
  error: {
    container: 'border-rose-200 bg-white text-[#0A0A0A]',
    icon: 'text-rose-600',
  },
  info: {
    container: 'border-neutral-200 bg-white text-[#0A0A0A]',
    icon: 'text-neutral-600',
  },
};

export default function ToastContainer() {
  const { toasts, removeToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
      aria-live="polite"
      aria-atomic="true"
    >
      {toasts.map((toast) => {
        const style = STYLES[toast.type] || STYLES.info;
        const Icon = toast.type === 'success' ? CheckCircleIcon : AlertCircleIcon;

        return (
          <div
            key={toast.id}
            role="alert"
            className={`animate-fade-up flex items-center gap-3 rounded-xl border px-4 py-3 text-[13px] font-medium shadow-elevated ${style.container}`}
          >
            <Icon className={`h-4 w-4 shrink-0 ${style.icon}`} />
            <span className="flex-1 leading-snug">{toast.message}</span>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              className="shrink-0 rounded-md p-1 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700"
              aria-label="Dismiss notification"
            >
              <XIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
