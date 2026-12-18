import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useToastStore, type ToastTone } from '../../store/toastStore';

const TONE_ACCENT: Record<ToastTone, string> = {
  success: 'border-l-[var(--positive)]',
  info: 'border-l-[var(--accent)]',
  warning: 'border-l-[var(--warning)]',
  error: 'border-l-[var(--danger)]',
};

function ToastIcon({ tone }: { tone: ToastTone }) {
  switch (tone) {
    case 'success':
      return (
        <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--positive)]" strokeWidth={1.75} />
      );
    case 'warning':
      return (
        <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--warning)]" strokeWidth={1.75} />
      );
    case 'error':
      return <XCircle className="h-4 w-4 shrink-0 text-[var(--danger)]" strokeWidth={1.75} />;
    default:
      return <Info className="h-4 w-4 shrink-0 text-[var(--accent-text)]" strokeWidth={1.75} />;
  }
}

export function ToastContainer() {
  const { toasts, dismiss } = useToastStore();

  if (toasts.length === 0) return null;

  return (
    <div
      className="no-print fixed right-4 bottom-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`riglab-enter flex items-center gap-3 rounded-xl border border-[var(--border-strong)] border-l-[3px] bg-[var(--bg-surface)] px-4 py-3 text-sm leading-5 font-medium text-[var(--text-primary)] [box-shadow:var(--shadow-float)] ${TONE_ACCENT[toast.tone]}`}
        >
          <ToastIcon tone={toast.tone} />
          <span className="flex-1">{toast.message}</span>
          <button
            type="button"
            onClick={() => dismiss(toast.id)}
            aria-label="Закрити сповіщення"
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[var(--text-muted)] transition-colors duration-150 hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>
      ))}
    </div>
  );
}
