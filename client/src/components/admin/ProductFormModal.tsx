import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, Save } from 'lucide-react';
import {
  CATEGORY_LABELS_UK,
  CATEGORY_SLUGS,
  type CaseSpecs,
  type CategorySlug,
  type CoolerSpecs,
  type CoolerType,
  type CpuSpecs,
  type FormFactor,
  type GpuSpecs,
  type MemoryType,
  type MotherboardSpecs,
  type ProductDto,
  type ProductSpecs,
  type PsuFormFactor,
  type PsuModular,
  type PsuSpecs,
  type RamSpecs,
  type StorageInterface,
  type StorageSpecs,
  type StorageType,
} from '@riglab/shared';
import { adminApi } from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { useToastStore } from '../../store/toastStore';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Modal } from '../ui/Modal';
import { Select } from '../ui/Select';

interface ProductFormModalProps {
  open: boolean;
  editingProduct: ProductDto | null;
  onClose: () => void;
  onSaved: (product: ProductDto) => void;
}

const LOCAL_IMAGE_OPTIONS: { value: string; label: string }[] = [
  { value: '/images/cpu-amd.jpg', label: 'Процесор AMD' },
  { value: '/images/cpu-intel.jpg', label: 'Процесор Intel' },
  { value: '/images/mb-atx.jpg', label: 'Материнська плата ATX' },
  { value: '/images/mb-matx.jpg', label: 'Материнська плата mATX' },
  { value: '/images/gpu-dual.jpg', label: 'Відеокарта 2-вентиляторна' },
  { value: '/images/gpu-triple.jpg', label: 'Відеокарта 3-вентиляторна' },
  { value: '/images/ram-ddr4.jpg', label: 'ОЗП DDR4' },
  { value: '/images/ram-ddr5.jpg', label: 'ОЗП DDR5' },
  { value: '/images/storage-nvme.jpg', label: 'Накопичувач NVMe M.2' },
  { value: '/images/storage-sata.jpg', label: 'Накопичувач SATA' },
  { value: '/images/psu-modular.jpg', label: 'БЖ модульний' },
  { value: '/images/psu-standard.jpg', label: 'БЖ стандартний' },
  { value: '/images/case-black.jpg', label: 'Корпус чорний' },
  { value: '/images/case-white.jpg', label: 'Корпус білий' },
  { value: '/images/cooler-air.svg', label: 'Повітряний кулер' },
  { value: '/images/cooler-liquid.jpg', label: 'Рідинне охолодження (СРО)' },
];

const DEFAULT_IMAGE_BY_CATEGORY: Record<CategorySlug, string> = {
  cpu: '/images/cpu-amd.jpg',
  motherboard: '/images/mb-atx.jpg',
  gpu: '/images/gpu-dual.jpg',
  ram: '/images/ram-ddr5.jpg',
  storage: '/images/storage-nvme.jpg',
  psu: '/images/psu-modular.jpg',
  case: '/images/case-black.jpg',
  cooler: '/images/cooler-air.svg',
};

function createDefaultSpecs(category: CategorySlug): ProductSpecs {
  switch (category) {
    case 'cpu':
      return {
        socket: 'AM5',
        cores: 6,
        threads: 12,
        baseClockGhz: 3.8,
        boostClockGhz: 5.1,
        memorySupport: ['DDR5'],
        hasIntegratedGpu: true,
        architecture: 'Zen 4',
      };
    case 'motherboard':
      return {
        socket: 'AM5',
        chipset: 'B650',
        formFactor: 'ATX',
        memoryType: 'DDR5',
        ramSlots: 4,
        maxRamGb: 192,
        m2Slots: 2,
        sataPorts: 4,
      };
    case 'gpu':
      return {
        vramGb: 12,
        memoryType: 'GDDR6X',
        lengthMm: 270,
        recommendedPsuWatts: 650,
        pcieVersion: 'PCIe 4.0 x16',
        outputs: '1x HDMI 2.1, 3x DisplayPort 1.4a',
      };
    case 'ram':
      return {
        memoryType: 'DDR5',
        capacityGb: 32,
        modules: 2,
        speedMhz: 6000,
        latency: 'CL30',
      };
    case 'storage':
      return {
        storageType: 'SSD',
        interface: 'NVMe_M2',
        capacityGb: 1000,
        readSpeedMb: 5000,
        writeSpeedMb: 4200,
        formFactor: 'M.2 2280',
      };
    case 'psu':
      return {
        wattage: 750,
        efficiency: '80+ Gold',
        modular: 'Full',
        formFactor: 'ATX',
      };
    case 'case':
      return {
        supportedFormFactors: ['ATX', 'mATX', 'Mini-ITX'],
        maxGpuLengthMm: 360,
        maxCoolerHeightMm: 170,
        maxRadiatorMm: 360,
        includedFans: 3,
        color: 'Чорний',
      };
    case 'cooler':
      return {
        coolerType: 'Air',
        supportedSockets: ['AM4', 'AM5', 'LGA1700'],
        maxTdpWatts: 220,
        heightMm: 155,
        noiseDb: 28,
      };
  }
}

const ALL_FORM_FACTORS: FormFactor[] = ['ATX', 'mATX', 'Mini-ITX'];
const ALL_MEMORY_TYPES: MemoryType[] = ['DDR4', 'DDR5'];
const COMMON_SOCKETS = ['AM4', 'AM5', 'LGA1700'] as const;

export function ProductFormModal({
  open,
  editingProduct,
  onClose,
  onSaved,
}: ProductFormModalProps) {
  const token = useAuthStore((s) => s.token);
  const pushToast = useToastStore((s) => s.push);

  const [categorySlug, setCategorySlug] = useState<CategorySlug>('cpu');
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [price, setPrice] = useState(10000);
  const [stock, setStock] = useState(5);
  const [tdpWatts, setTdpWatts] = useState(65);
  const [performanceScore, setPerformanceScore] = useState(75);
  const [imageUrl, setImageUrl] = useState('/images/cpu-amd.jpg');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [specs, setSpecs] = useState<ProductSpecs>(() => createDefaultSpecs('cpu'));

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingProduct) {
      setCategorySlug(editingProduct.categorySlug);
      setSku(editingProduct.sku);
      setName(editingProduct.name);
      setBrand(editingProduct.brand);
      setPrice(editingProduct.price);
      setStock(editingProduct.stock);
      setTdpWatts(editingProduct.tdpWatts);
      setPerformanceScore(editingProduct.performanceScore);
      setImageUrl(editingProduct.imageUrl);
      setDescription(editingProduct.description);
      setIsActive(editingProduct.isActive);
      setSpecs(JSON.parse(JSON.stringify(editingProduct.specs)) as ProductSpecs);
    } else {
      setCategorySlug('cpu');
      setSku('');
      setName('');
      setBrand('');
      setPrice(10000);
      setStock(5);
      setTdpWatts(65);
      setPerformanceScore(75);
      setImageUrl(DEFAULT_IMAGE_BY_CATEGORY.cpu);
      setDescription('');
      setIsActive(true);
      setSpecs(createDefaultSpecs('cpu'));
    }
  }, [open, editingProduct]);

  const handleCategoryChange = (nextCategory: CategorySlug) => {
    setCategorySlug(nextCategory);
    setSpecs(createDefaultSpecs(nextCategory));
    if (!editingProduct) {
      setImageUrl(DEFAULT_IMAGE_BY_CATEGORY[nextCategory]);
      setTdpWatts(nextCategory === 'cpu' ? 65 : nextCategory === 'gpu' ? 200 : 0);
    }
  };

  const updateSpecsField = <K extends string>(key: K, value: unknown) => {
    setSpecs((prev) => ({ ...prev, [key]: value }) as ProductSpecs);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setError(null);
    setSaving(true);

    // Clean cooler radiatorMm if Air
    const preparedSpecs: Record<string, unknown> = { ...(specs as unknown as Record<string, unknown>) };
    if (categorySlug === 'cooler') {
      const c = specs as CoolerSpecs;
      if (c.coolerType === 'Air' || !c.radiatorMm) {
        delete preparedSpecs.radiatorMm;
      }
    }

    const payload = {
      sku: sku.trim(),
      name: name.trim(),
      brand: brand.trim(),
      categorySlug,
      price: Math.round(Number(price)),
      stock: Math.round(Number(stock)),
      tdpWatts: Math.round(Number(tdpWatts)),
      performanceScore: Math.round(Number(performanceScore)),
      imageUrl: imageUrl.trim(),
      description: description.trim(),
      isActive,
      specs: preparedSpecs,
    };

    try {
      const res = editingProduct
        ? await adminApi.updateProduct(editingProduct.id, payload, token)
        : await adminApi.createProduct(payload, token);

      pushToast(
        editingProduct
          ? `Товар «${res.data.name}» оновлено`
          : `Товар «${res.data.name}» додано до каталогу`,
        'success',
      );
      onSaved(res.data);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Помилка збереження товару');
    } finally {
      setSaving(false);
    }
  };

  const renderDynamicSpecsFields = () => {
    switch (categorySlug) {
      case 'cpu': {
        const s = specs as CpuSpecs;
        return (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input
              label="Сокет"
              value={s.socket}
              onChange={(e) => updateSpecsField('socket', e.target.value)}
              placeholder="AM5 / AM4 / LGA1700"
              required
            />
            <Input
              label="Архітектура"
              value={s.architecture}
              onChange={(e) => updateSpecsField('architecture', e.target.value)}
              placeholder="Zen 4 / Raptor Lake"
              required
            />
            <Input
              label="Ядер"
              type="number"
              min={1}
              value={s.cores}
              onChange={(e) => updateSpecsField('cores', Number(e.target.value))}
              required
            />
            <Input
              label="Потоків"
              type="number"
              min={1}
              value={s.threads}
              onChange={(e) => updateSpecsField('threads', Number(e.target.value))}
              required
            />
            <Input
              label="Базова частота (ГГц)"
              type="number"
              step="0.1"
              min={0.5}
              value={s.baseClockGhz}
              onChange={(e) => updateSpecsField('baseClockGhz', Number(e.target.value))}
              required
            />
            <Input
              label="Boost частота (ГГц)"
              type="number"
              step="0.1"
              min={0.5}
              value={s.boostClockGhz}
              onChange={(e) => updateSpecsField('boostClockGhz', Number(e.target.value))}
              required
            />
            <div className="sm:col-span-2">
              <span className="mb-2 block text-sm font-medium text-[var(--text-secondary)]">
                Підтримка ОЗП
              </span>
              <div className="flex flex-wrap gap-3">
                {ALL_MEMORY_TYPES.map((mem) => {
                  const checked = s.memorySupport.includes(mem);
                  return (
                    <label
                      key={mem}
                      className="flex cursor-pointer items-center gap-2 text-sm text-[var(--text-primary)]"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        className="h-4 w-4 rounded border-[var(--border-strong)] accent-[var(--accent)]"
                        onChange={() => {
                          const next = checked
                            ? s.memorySupport.filter((m) => m !== mem)
                            : [...s.memorySupport, mem];
                          if (next.length > 0) updateSpecsField('memorySupport', next);
                        }}
                      />
                      <span className="font-mono text-xs">{mem}</span>
                    </label>
                  );
                })}
              </div>
            </div>
            <label className="flex cursor-pointer items-center gap-2 self-end pb-2 text-sm text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={s.hasIntegratedGpu}
                className="h-4 w-4 rounded border-[var(--border-strong)] accent-[var(--accent)]"
                onChange={(e) => updateSpecsField('hasIntegratedGpu', e.target.checked)}
              />
              Вбудована графіка (iGPU)
            </label>
          </div>
        );
      }
      case 'motherboard': {
        const s = specs as MotherboardSpecs;
        return (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input
              label="Сокет"
              value={s.socket}
              onChange={(e) => updateSpecsField('socket', e.target.value)}
              required
            />
            <Input
              label="Чипсет"
              value={s.chipset}
              onChange={(e) => updateSpecsField('chipset', e.target.value)}
              required
            />
            <Select
              label="Форм-фактор"
              value={s.formFactor}
              onChange={(e) => updateSpecsField('formFactor', e.target.value as FormFactor)}
            >
              {ALL_FORM_FACTORS.map((ff) => (
                <option key={ff} value={ff}>
                  {ff}
                </option>
              ))}
            </Select>
            <Select
              label="Тип пам’яті"
              value={s.memoryType}
              onChange={(e) => updateSpecsField('memoryType', e.target.value as MemoryType)}
            >
              {ALL_MEMORY_TYPES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </Select>
            <Input
              label="Слотів ОЗП"
              type="number"
              min={1}
              max={8}
              value={s.ramSlots}
              onChange={(e) => updateSpecsField('ramSlots', Number(e.target.value))}
              required
            />
            <Input
              label="Макс. ОЗП (ГБ)"
              type="number"
              min={16}
              value={s.maxRamGb}
              onChange={(e) => updateSpecsField('maxRamGb', Number(e.target.value))}
              required
            />
            <Input
              label="Слотів M.2"
              type="number"
              min={0}
              value={s.m2Slots}
              onChange={(e) => updateSpecsField('m2Slots', Number(e.target.value))}
              required
            />
            <Input
              label="Портів SATA"
              type="number"
              min={0}
              value={s.sataPorts}
              onChange={(e) => updateSpecsField('sataPorts', Number(e.target.value))}
              required
            />
          </div>
        );
      }
      case 'gpu': {
        const s = specs as GpuSpecs;
        return (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input
              label="Відеопам’ять (ГБ)"
              type="number"
              min={2}
              value={s.vramGb}
              onChange={(e) => updateSpecsField('vramGb', Number(e.target.value))}
              required
            />
            <Input
              label="Тип пам’яті"
              value={s.memoryType}
              onChange={(e) => updateSpecsField('memoryType', e.target.value)}
              placeholder="GDDR6 / GDDR6X"
              required
            />
            <Input
              label="Довжина (мм)"
              type="number"
              min={100}
              value={s.lengthMm}
              onChange={(e) => updateSpecsField('lengthMm', Number(e.target.value))}
              required
            />
            <Input
              label="Рекомендований БЖ (Вт)"
              type="number"
              min={300}
              value={s.recommendedPsuWatts}
              onChange={(e) => updateSpecsField('recommendedPsuWatts', Number(e.target.value))}
              required
            />
            <Input
              label="Інтерфейс PCIe"
              value={s.pcieVersion}
              onChange={(e) => updateSpecsField('pcieVersion', e.target.value)}
              required
            />
            <Input
              label="Відеовиходи"
              value={s.outputs}
              onChange={(e) => updateSpecsField('outputs', e.target.value)}
              required
            />
          </div>
        );
      }
      case 'ram': {
        const s = specs as RamSpecs;
        return (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Select
              label="Тип ОЗП"
              value={s.memoryType}
              onChange={(e) => updateSpecsField('memoryType', e.target.value as MemoryType)}
            >
              {ALL_MEMORY_TYPES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </Select>
            <Input
              label="Обсяг (ГБ)"
              type="number"
              min={4}
              value={s.capacityGb}
              onChange={(e) => updateSpecsField('capacityGb', Number(e.target.value))}
              required
            />
            <Input
              label="Кількість модулів"
              type="number"
              min={1}
              max={8}
              value={s.modules}
              onChange={(e) => updateSpecsField('modules', Number(e.target.value))}
              required
            />
            <Input
              label="Частота (МГц)"
              type="number"
              min={1600}
              value={s.speedMhz}
              onChange={(e) => updateSpecsField('speedMhz', Number(e.target.value))}
              required
            />
            <Input
              label="Таймінги (CAS)"
              value={s.latency}
              onChange={(e) => updateSpecsField('latency', e.target.value)}
              placeholder="CL30"
              required
            />
          </div>
        );
      }
      case 'storage': {
        const s = specs as StorageSpecs;
        return (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Select
              label="Тип накопичувача"
              value={s.storageType}
              onChange={(e) => updateSpecsField('storageType', e.target.value as StorageType)}
            >
              <option value="SSD">SSD</option>
              <option value="HDD">HDD</option>
            </Select>
            <Select
              label="Інтерфейс"
              value={s.interface}
              onChange={(e) => updateSpecsField('interface', e.target.value as StorageInterface)}
            >
              <option value="NVMe_M2">NVMe M.2</option>
              <option value="SATA">SATA</option>
            </Select>
            <Input
              label="Обсяг (ГБ)"
              type="number"
              min={120}
              value={s.capacityGb}
              onChange={(e) => updateSpecsField('capacityGb', Number(e.target.value))}
              required
            />
            <Input
              label="Читання (МБ/с)"
              type="number"
              min={50}
              value={s.readSpeedMb}
              onChange={(e) => updateSpecsField('readSpeedMb', Number(e.target.value))}
              required
            />
            <Input
              label="Запис (МБ/с)"
              type="number"
              min={50}
              value={s.writeSpeedMb}
              onChange={(e) => updateSpecsField('writeSpeedMb', Number(e.target.value))}
              required
            />
            <Input
              label="Форм-фактор"
              value={s.formFactor}
              onChange={(e) => updateSpecsField('formFactor', e.target.value)}
              placeholder="M.2 2280 / 2.5&quot;"
              required
            />
          </div>
        );
      }
      case 'psu': {
        const s = specs as PsuSpecs;
        return (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Потужність (Вт)"
              type="number"
              min={300}
              value={s.wattage}
              onChange={(e) => updateSpecsField('wattage', Number(e.target.value))}
              required
            />
            <Input
              label="Сертифікат ККД"
              value={s.efficiency}
              onChange={(e) => updateSpecsField('efficiency', e.target.value)}
              placeholder="80+ Gold"
              required
            />
            <Select
              label="Модульність"
              value={s.modular}
              onChange={(e) => updateSpecsField('modular', e.target.value as PsuModular)}
            >
              <option value="Full">Повністю модульний</option>
              <option value="Semi">Напівмодульний</option>
              <option value="Non">Немодульний</option>
            </Select>
            <Select
              label="Форм-фактор"
              value={s.formFactor}
              onChange={(e) => updateSpecsField('formFactor', e.target.value as PsuFormFactor)}
            >
              <option value="ATX">ATX</option>
              <option value="SFX">SFX</option>
            </Select>
          </div>
        );
      }
      case 'case': {
        const s = specs as CaseSpecs;
        return (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-3">
              <span className="mb-2 block text-sm font-medium text-[var(--text-secondary)]">
                Підтримувані форм-фактори плат
              </span>
              <div className="flex flex-wrap gap-3">
                {ALL_FORM_FACTORS.map((ff) => {
                  const checked = s.supportedFormFactors.includes(ff);
                  return (
                    <label
                      key={ff}
                      className="flex cursor-pointer items-center gap-2 text-sm text-[var(--text-primary)]"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        className="h-4 w-4 rounded border-[var(--border-strong)] accent-[var(--accent)]"
                        onChange={() => {
                          const next = checked
                            ? s.supportedFormFactors.filter((f) => f !== ff)
                            : [...s.supportedFormFactors, ff];
                          if (next.length > 0) updateSpecsField('supportedFormFactors', next);
                        }}
                      />
                      <span className="font-mono text-xs">{ff}</span>
                    </label>
                  );
                })}
              </div>
            </div>
            <Input
              label="Макс. довжина GPU (мм)"
              type="number"
              min={150}
              value={s.maxGpuLengthMm}
              onChange={(e) => updateSpecsField('maxGpuLengthMm', Number(e.target.value))}
              required
            />
            <Input
              label="Макс. висота кулера (мм)"
              type="number"
              min={80}
              value={s.maxCoolerHeightMm}
              onChange={(e) => updateSpecsField('maxCoolerHeightMm', Number(e.target.value))}
              required
            />
            <Input
              label="Макс. радіатор СРО (мм)"
              type="number"
              min={0}
              value={s.maxRadiatorMm}
              onChange={(e) => updateSpecsField('maxRadiatorMm', Number(e.target.value))}
              required
            />
            <Input
              label="Вентиляторів у комплекті"
              type="number"
              min={0}
              value={s.includedFans}
              onChange={(e) => updateSpecsField('includedFans', Number(e.target.value))}
              required
            />
            <Input
              label="Колір"
              value={s.color}
              onChange={(e) => updateSpecsField('color', e.target.value)}
              required
            />
          </div>
        );
      }
      case 'cooler': {
        const s = specs as CoolerSpecs;
        return (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Select
              label="Тип охолодження"
              value={s.coolerType}
              onChange={(e) => {
                const val = e.target.value as CoolerType;
                setSpecs((prev) => {
                  const curr = prev as CoolerSpecs;
                  return {
                    ...curr,
                    coolerType: val,
                    radiatorMm: val === 'Liquid' ? (curr.radiatorMm ?? 240) : undefined,
                  };
                });
              }}
            >
              <option value="Air">Повітряне</option>
              <option value="Liquid">Рідинне (СРО)</option>
            </Select>
            <Input
              label="Макс. TDP (Вт)"
              type="number"
              min={50}
              value={s.maxTdpWatts}
              onChange={(e) => updateSpecsField('maxTdpWatts', Number(e.target.value))}
              required
            />
            <Input
              label="Висота (мм)"
              type="number"
              min={20}
              value={s.heightMm}
              onChange={(e) => updateSpecsField('heightMm', Number(e.target.value))}
              required
            />
            {s.coolerType === 'Liquid' && (
              <Input
                label="Розмір радіатора (мм)"
                type="number"
                min={120}
                value={s.radiatorMm ?? 240}
                onChange={(e) => updateSpecsField('radiatorMm', Number(e.target.value))}
                required
              />
            )}
            <Input
              label="Рівень шуму (дБ)"
              type="number"
              step="0.5"
              min={10}
              value={s.noiseDb}
              onChange={(e) => updateSpecsField('noiseDb', Number(e.target.value))}
              required
            />
            <div className="sm:col-span-3">
              <span className="mb-2 block text-sm font-medium text-[var(--text-secondary)]">
                Підтримувані сокети
              </span>
              <div className="flex flex-wrap gap-3">
                {COMMON_SOCKETS.map((sock) => {
                  const checked = s.supportedSockets.includes(sock);
                  return (
                    <label
                      key={sock}
                      className="flex cursor-pointer items-center gap-2 text-sm text-[var(--text-primary)]"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        className="h-4 w-4 rounded border-[var(--border-strong)] accent-[var(--accent)]"
                        onChange={() => {
                          const next = checked
                            ? s.supportedSockets.filter((item) => item !== sock)
                            : [...s.supportedSockets, sock];
                          if (next.length > 0) updateSpecsField('supportedSockets', next);
                        }}
                      />
                      <span className="font-mono text-xs">{sock}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        );
      }
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingProduct ? `Редагування: ${editingProduct.name}` : 'Новий товар у каталозі'}
      subtitle="Технічні характеристики валідуються на сервері відповідно до обраної категорії"
      maxWidthClass="max-w-3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Core fields */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Select
            label="Категорія"
            value={categorySlug}
            disabled={Boolean(editingProduct)}
            onChange={(e) => handleCategoryChange(e.target.value as CategorySlug)}
          >
            {CATEGORY_SLUGS.map((slug) => (
              <option key={slug} value={slug}>
                {CATEGORY_LABELS_UK[slug]}
              </option>
            ))}
          </Select>

          <Input
            label="SKU (артикул)"
            value={sku}
            onChange={(e) => setSku(e.target.value)}
            placeholder="CPU-AMD-9600X"
            required
            minLength={3}
          />

          <Input
            label="Виробник (бренд)"
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            placeholder="AMD / ASUS / MSI"
            required
            minLength={2}
          />

          <div className="sm:col-span-3">
            <Input
              label="Назва товару"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="AMD Ryzen 5 9600X"
              required
              minLength={3}
            />
          </div>

          <Input
            label="Ціна (₴)"
            type="number"
            min={1}
            value={price}
            onChange={(e) => setPrice(Number(e.target.value))}
            required
          />

          <Input
            label="Залишок на складі (шт.)"
            type="number"
            min={0}
            value={stock}
            onChange={(e) => setStock(Number(e.target.value))}
            required
          />

          <Input
            label="Індекс продуктивності (1–100)"
            type="number"
            min={1}
            max={100}
            value={performanceScore}
            onChange={(e) => setPerformanceScore(Number(e.target.value))}
            required
          />

          <Input
            label="TDP / Споживання (Вт)"
            type="number"
            min={0}
            max={1500}
            value={tdpWatts}
            onChange={(e) => setTdpWatts(Number(e.target.value))}
            required
          />

          <div className="flex items-end gap-3 sm:col-span-2">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-studio)] p-1">
              <img
                src={imageUrl}
                alt="Попередній перегляд зображення"
                className="h-full w-full object-contain mix-blend-multiply"
              />
            </div>
            <div className="min-w-0 flex-1">
              <Select
                label="Зображення (локальна студійна бібліотека)"
                value={
                  LOCAL_IMAGE_OPTIONS.some((o) => o.value === imageUrl)
                    ? imageUrl
                    : LOCAL_IMAGE_OPTIONS[0]!.value
                }
                onChange={(e) => setImageUrl(e.target.value)}
              >
                {LOCAL_IMAGE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label} ({opt.value})
                  </option>
                ))}
              </Select>
            </div>
          </div>
        </div>

        {/* Description */}
        <div>
          <label
            htmlFor="product-description"
            className="mb-2 block text-sm font-medium text-[var(--text-secondary)]"
          >
            Опис товару (українською)
          </label>
          <textarea
            id="product-description"
            rows={2}
            required
            minLength={5}
            maxLength={2000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Короткий технічний опис комплектуючого"
            className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-[border-color,box-shadow] duration-150 ease-[var(--ease-riglab)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
          />
        </div>

        {/* Dynamic Specs Box */}
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-page)] p-4">
          <div className="mb-4 flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
            <h3 className="text-sm font-medium text-[var(--text-primary)]">
              Специфікації категорії «{CATEGORY_LABELS_UK[categorySlug]}»
            </h3>
            <span className="font-mono text-xs leading-4 text-[var(--text-muted)]">
              {categorySlug}
            </span>
          </div>
          {renderDynamicSpecsFields()}
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-sm text-[var(--text-secondary)]">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 rounded border-[var(--border-strong)] accent-[var(--accent)]"
          />
          <span>Товар активний та відображається у вітрині каталогу</span>
        </label>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-[var(--danger-border)] bg-[var(--danger-soft)] p-3 text-xs leading-5 text-[var(--danger)]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
            <span>{error}</span>
          </div>
        )}

        <div className="flex justify-end gap-2 border-t border-[var(--border-hairline)] pt-4">
          <Button type="button" variant="ghost" onClick={onClose}>
            Скасувати
          </Button>
          <Button
            type="submit"
            variant="primary"
            loading={saving}
            leftIcon={<Save className="h-4 w-4" strokeWidth={1.5} />}
          >
            {editingProduct ? 'Зберегти зміни' : 'Створити товар'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
