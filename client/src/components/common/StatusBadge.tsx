import {
  LOW_STOCK_THRESHOLD,
  ORDER_STATUS_LABELS_UK,
  type CompatibilityStatus,
  type OrderStatus,
} from '@riglab/shared';
import { Badge, type BadgeTone } from '../ui/Badge';

type StatusBadgeProps =
  | { kind: 'stock'; stock: number; showCount?: boolean }
  | { kind: 'order'; status: OrderStatus }
  | { kind: 'compatibility'; status: CompatibilityStatus };

const ORDER_TONES: Record<OrderStatus, BadgeTone> = {
  NEW: 'sky',
  CONFIRMED: 'indigo',
  ASSEMBLING: 'amber',
  SHIPPED: 'indigo',
  COMPLETED: 'emerald',
  CANCELLED: 'rose',
};

const COMPAT_CONFIG: Record<CompatibilityStatus, { label: string; tone: BadgeTone }> = {
  COMPATIBLE: { label: 'Сумісно', tone: 'emerald' },
  WARNING: { label: 'Є попередження', tone: 'amber' },
  INCOMPATIBLE: { label: 'Несумісно', tone: 'rose' },
};

export function StatusBadge(props: StatusBadgeProps) {
  if (props.kind === 'stock') {
    if (props.stock <= 0) {
      return (
        <Badge tone="rose" dot>
          Немає в наявності
        </Badge>
      );
    }
    if (props.stock <= LOW_STOCK_THRESHOLD) {
      return (
        <Badge tone="amber" dot>
          {props.showCount ? `Закінчується (${props.stock} шт.)` : 'Закінчується'}
        </Badge>
      );
    }
    return (
      <Badge tone="emerald" dot>
        {props.showCount ? `В наявності (${props.stock} шт.)` : 'В наявності'}
      </Badge>
    );
  }

  if (props.kind === 'order') {
    return (
      <Badge tone={ORDER_TONES[props.status]} dot>
        {ORDER_STATUS_LABELS_UK[props.status]}
      </Badge>
    );
  }

  const compat = COMPAT_CONFIG[props.status];
  return (
    <Badge tone={compat.tone} dot>
      {compat.label}
    </Badge>
  );
}
