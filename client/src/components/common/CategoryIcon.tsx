import {
  Box,
  CircuitBoard,
  Cpu,
  Fan,
  HardDrive,
  MemoryStick,
  MonitorPlay,
  Zap,
} from 'lucide-react';
import type { CategorySlug } from '@riglab/shared';

interface CategoryIconProps {
  slug: CategorySlug;
  className?: string;
  strokeWidth?: number;
}

export function CategoryIcon({
  slug,
  className = 'h-4 w-4',
  strokeWidth = 1.5,
}: CategoryIconProps) {
  switch (slug) {
    case 'cpu':
      return <Cpu className={className} strokeWidth={strokeWidth} />;
    case 'motherboard':
      return <CircuitBoard className={className} strokeWidth={strokeWidth} />;
    case 'gpu':
      return <MonitorPlay className={className} strokeWidth={strokeWidth} />;
    case 'ram':
      return <MemoryStick className={className} strokeWidth={strokeWidth} />;
    case 'storage':
      return <HardDrive className={className} strokeWidth={strokeWidth} />;
    case 'psu':
      return <Zap className={className} strokeWidth={strokeWidth} />;
    case 'case':
      return <Box className={className} strokeWidth={strokeWidth} />;
    case 'cooler':
      return <Fan className={className} strokeWidth={strokeWidth} />;
  }
}
