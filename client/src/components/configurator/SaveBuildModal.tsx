import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { LogIn, Save } from 'lucide-react';
import {
  BUILD_PURPOSES,
  BUILD_PURPOSE_LABELS_UK,
  type BuildPurpose,
} from '@riglab/shared';
import { buildsApi } from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { slotsToIdMap, useConfiguratorStore } from '../../store/configuratorStore';
import { useToastStore } from '../../store/toastStore';
import { PriceDisplay } from '../common/PriceDisplay';
import { StatusBadge } from '../common/StatusBadge';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Modal } from '../ui/Modal';
import { Select } from '../ui/Select';

interface SaveBuildModalProps {
  open: boolean;
  onClose: () => void;
}

export function SaveBuildModal({ open, onClose }: SaveBuildModalProps) {
  const token = useAuthStore((s) => s.token);
  const slots = useConfiguratorStore((s) => s.slots);
  const validation = useConfiguratorStore((s) => s.validation);
  const autoBuildInfo = useConfiguratorStore((s) => s.autoBuildInfo);
  const getTotalPrice = useConfiguratorStore((s) => s.getTotalPrice);
  const getSelectedCount = useConfiguratorStore((s) => s.getSelectedCount);
  const pushToast = useToastStore((s) => s.push);

  const [name, setName] = useState('');
  const [purpose, setPurpose] = useState<BuildPurpose>('CUSTOM');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (autoBuildInfo) {
      setPurpose(autoBuildInfo.purpose);
      setName(`${BUILD_PURPOSE_LABELS_UK[autoBuildInfo.purpose]} (автопідбір)`);
    } else {
      setPurpose('CUSTOM');
      const cpuName = slots.cpu?.name.split(' ').slice(0, 3).join(' ');
      setName(cpuName ? `Збірка на ${cpuName}` : 'Моя конфігурація ПК');
    }
  }, [open, autoBuildInfo, slots.cpu?.name]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;

    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError('Введіть назву збірки (щонайменше 2 символи).');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const created = await buildsApi.create(
        {
          name: trimmed,
          purpose,
          slots: slotsToIdMap(slots),
        },
        token,
      );
      pushToast(`Збірку «${created.data.name}» збережено в особистому кабінеті`, 'success');
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Не вдалося зберегти збірку');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Збереження конфігурації ПК"
      subtitle="Збережіть поточний набір комплектуючих, щоб повернутися до нього пізніше або роздрукувати специфікацію"
      maxWidthClass="max-w-lg"
    >
      {!token ? (
        <div className="space-y-4 py-2 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Щоб зберігати збірки ПК у своєму профілі, увійдіть в обліковий запис або зареєструйтесь.
            Ваша поточна конфігурація збережеться локально в браузері.
          </p>
          <div className="flex justify-center gap-3">
            <Button variant="ghost" onClick={onClose}>
              Пізніше
            </Button>
            <Link to="/auth?redirect=/configurator" onClick={onClose}>
              <Button variant="primary" leftIcon={<LogIn className="h-4 w-4" />}>
                Увійти / Реєстрація
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/60">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Компонентів: {getSelectedCount()} / 8
              </div>
              <PriceDisplay amount={getTotalPrice()} size="md" />
            </div>
            {validation && <StatusBadge kind="compatibility" status={validation.status} />}
          </div>

          <Input
            label="Назва збірки"
            name="buildName"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Наприклад: Ігровий ПК 2K на RTX 4070"
            maxLength={120}
            required
          />

          <Select
            label="Призначення конфігурації"
            name="buildPurpose"
            value={purpose}
            onChange={(e) => setPurpose(e.target.value as BuildPurpose)}
          >
            {BUILD_PURPOSES.map((p) => (
              <option key={p} value={p}>
                {BUILD_PURPOSE_LABELS_UK[p]}
              </option>
            ))}
          </Select>

          {error && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Скасувати
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={saving}
              leftIcon={<Save className="h-4 w-4" />}
            >
              Зберегти збірку
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
