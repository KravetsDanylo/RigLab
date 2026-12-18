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
}

export function CategoryIcon({ slug, className = 'h-5 w-5' }: CategoryIconProps) {
  switch (slug) {
    case 'cpu':
      return <Cpu className={className} />;
    case 'motherboard':
      return <CircuitBoard className={className} />;
    case 'gpu':
      return <MonitorPlay className={className} />;
    case 'ram':
      return <MemoryStick className={className} />;
    case 'storage':
      return <HardDrive className={className} />;
    case 'psu':
      return <Zap className={className} />;
    case 'case':
      return <Box className={className} />;
    case 'cooler':
      return <Fan className={className} />;
  }
}
