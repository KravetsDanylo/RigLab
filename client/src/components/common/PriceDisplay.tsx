import { formatUah } from '../../utils/formatters';

interface PriceDisplayProps {
  amount: number;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES = {
  sm: 'text-sm font-medium',
  md: 'text-base font-medium',
  lg: 'text-lg font-semibold',
  xl: 'text-2xl sm:text-3xl font-semibold tracking-[-0.02em]',
};

export function PriceDisplay({ amount, size = 'md', className = '' }: PriceDisplayProps) {
  return (
    <span className={`tabular-nums text-[var(--text-primary)] ${SIZE_CLASSES[size]} ${className}`}>
      {formatUah(amount)}
    </span>
  );
}
