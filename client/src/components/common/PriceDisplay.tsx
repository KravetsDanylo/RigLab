import { formatUah } from '../../utils/formatters';

interface PriceDisplayProps {
  amount: number;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES = {
  sm: 'text-sm font-semibold',
  md: 'text-base font-bold',
  lg: 'text-xl font-bold',
  xl: 'text-2xl sm:text-3xl font-extrabold tracking-tight',
};

export function PriceDisplay({ amount, size = 'md', className = '' }: PriceDisplayProps) {
  return (
    <span
      className={`tabular-nums text-slate-900 dark:text-slate-50 ${SIZE_CLASSES[size]} ${className}`}
    >
      {formatUah(amount)}
    </span>
  );
}
