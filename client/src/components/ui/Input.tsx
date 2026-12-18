import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, helperText, leftIcon, className = '', id, ...rest },
  ref,
) {
  const inputId = id ?? rest.name;
  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={inputId}
          className="mb-2 block text-sm font-medium text-[var(--text-secondary)]"
        >
          {label}
        </label>
      )}
      <div className="relative">
        {leftIcon && (
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-[var(--text-muted)]">
            {leftIcon}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          className={`h-10 w-full rounded-lg border bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-[border-color,box-shadow] duration-150 ease-[var(--ease-riglab)] focus:outline-none focus:ring-2 ${
            leftIcon ? 'pl-10' : ''
          } ${
            error
              ? 'border-[var(--danger)] focus:border-[var(--danger)] focus:ring-[var(--danger-soft)]'
              : 'border-[var(--border-strong)] focus:border-[var(--accent)] focus:ring-[var(--accent-soft)]'
          } ${className}`}
          {...rest}
        />
      </div>
      {error ? (
        <p className="mt-1 text-xs leading-4 text-[var(--danger)]">{error}</p>
      ) : helperText ? (
        <p className="mt-1 text-xs leading-4 text-[var(--text-muted)]">{helperText}</p>
      ) : null}
    </div>
  );
});
