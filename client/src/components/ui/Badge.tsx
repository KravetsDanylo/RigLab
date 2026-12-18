import type { HTMLAttributes } from 'react';

export type BadgeTone = 'neutral' | 'indigo' | 'emerald' | 'amber' | 'rose' | 'sky';

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  dot?: boolean;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral:
    'bg-[var(--bg-raised)] text-[var(--text-secondary)] border-[var(--border-hairline)]',
  indigo:
    'bg-[var(--accent-soft)] text-[var(--accent-text)] border-[var(--accent-border)]',
  emerald:
    'bg-[var(--positive-soft)] text-[var(--positive)] border-[var(--positive-border)]',
  amber:
    'bg-[var(--warning-soft)] text-[var(--warning)] border-[var(--warning-border)]',
  rose:
    'bg-[var(--danger-soft)] text-[var(--danger)] border-[var(--danger-border)]',
  sky:
    'bg-[var(--info-soft)] text-[var(--info)] border-[var(--info-border)]',
};

export function Badge({
  tone = 'neutral',
  dot = false,
  className = '',
  children,
  ...rest
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs leading-4 font-medium ${TONE_CLASSES[tone]} ${className}`}
      {...rest}
    >
      {dot && (
        <span
          className="h-1.5 w-1.5 shrink-0 rounded-full bg-current"
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  );
}
