interface SpecBadgeProps {
  label: string;
  highlight?: boolean;
  className?: string;
}

export function SpecBadge({ label, highlight = false, className = '' }: SpecBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-xs leading-4 tabular-nums ${
        highlight
          ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
          : 'border-[var(--border-hairline)] bg-[var(--bg-raised)] text-[var(--text-secondary)]'
      } ${className}`}
    >
      {label}
    </span>
  );
}
