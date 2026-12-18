import type { BalanceAnalysisDto } from '@riglab/shared';
import type { EngineBuildSlots } from './types.js';

export function analyzeBalance(slots: EngineBuildSlots): BalanceAnalysisDto {
  const cpu = slots.cpu;
  const gpu = slots.gpu;

  if (!cpu || !gpu) {
    return {
      status: 'INCOMPLETE',
      cpuScore: cpu ? cpu.performanceScore : null,
      gpuScore: gpu ? gpu.performanceScore : null,
      deltaPercent: null,
      bottleneckComponent: null,
      message:
        'Для оцінки балансу системи оберіть одночасно процесор (CPU) та дискретну відеокарту (GPU).',
    };
  }

  const cpuScore = cpu.performanceScore;
  const gpuScore = gpu.performanceScore;
  const maxScore = Math.max(cpuScore, gpuScore, 1);
  const delta = Math.abs(cpuScore - gpuScore) / maxScore;
  const deltaPercent = Math.round(delta * 100);

  if (delta <= 0.2) {
    return {
      status: 'BALANCED',
      cpuScore,
      gpuScore,
      deltaPercent,
      bottleneckComponent: null,
      message: `Збалансована зв’язка CPU та GPU (розбіжність ${deltaPercent}%). Компоненти оптимально розкривають потенціал одне одного.`,
    };
  }

  const bottleneckComponent: 'cpu' | 'gpu' = cpuScore < gpuScore ? 'cpu' : 'gpu';
  const weakerLabel = bottleneckComponent === 'cpu' ? 'процесор (CPU)' : 'відеокарта (GPU)';

  if (delta <= 0.35) {
    return {
      status: 'SLIGHT_BOTTLENECK',
      cpuScore,
      gpuScore,
      deltaPercent,
      bottleneckComponent,
      message: `Незначний дисбаланс (${deltaPercent}%): ${weakerLabel} дещо поступається за рівнем продуктивності. Для більшості задач система працюватиме стабільно.`,
    };
  }

  return {
    status: 'BOTTLENECK',
    cpuScore,
    gpuScore,
    deltaPercent,
    bottleneckComponent,
    message: `Помітне вузьке місце (${deltaPercent}%): ${weakerLabel} суттєво обмежує потенціал системи. Рекомендується перерозподілити бюджет між CPU та GPU.`,
  };
}
