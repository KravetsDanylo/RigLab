interface SpecBadgeProps {
  label: string;
  highlight?: boolean;
  className?: string;
}

export function SpecBadge({ label, highlight = false, className = '' }: SpecBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium leading-4 ${
        highlight
          ? 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300'
          : 'border-slate-200 bg-slate-100/90 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
      } ${className}`}
    >
      {label}
    </span>
  );
}
