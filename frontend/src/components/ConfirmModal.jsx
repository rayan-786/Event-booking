export default function ConfirmModal({
  title,
  message,
  confirmLabel = 'Confirm',
  isProcessing = false,
  onConfirm,
  onCancel,
}) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <h3 id="confirm-modal-title" className="text-lg font-bold text-slate-900">
          {title}
        </h3>
        <p className="mt-2 text-sm text-slate-600">{message}</p>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button type="button" onClick={onCancel} className="btn-secondary" disabled={isProcessing}>
            Keep
          </button>
          <button type="button" onClick={onConfirm} className="btn-danger" disabled={isProcessing}>
            {isProcessing ? 'Cancelling...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
