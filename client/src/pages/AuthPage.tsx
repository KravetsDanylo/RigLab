import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, LogIn, Shield, User, UserPlus } from 'lucide-react';
import { authApi } from '../services/api';
import { useAuthStore } from '../store/authStore';
import { useToastStore } from '../store/toastStore';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';

type AuthTab = 'login' | 'register';

export function AuthPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectParam = searchParams.get('redirect');
  const safeRedirect =
    redirectParam && redirectParam.startsWith('/') && !redirectParam.startsWith('//')
      ? redirectParam
      : null;

  const user = useAuthStore((s) => s.user);
  const setSession = useAuthStore((s) => s.setSession);
  const pushToast = useToastStore((s) => s.push);

  const [tab, setTab] = useState<AuthTab>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (user) {
    return <Navigate to={safeRedirect ?? (user.role === 'ADMIN' ? '/admin' : '/profile')} replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (tab === 'login') {
        const res = await authApi.login({
          email: email.trim(),
          password,
        });
        setSession(res.data.token, res.data.user);
        pushToast(`Вхід виконано: ${res.data.user.name}`, 'success');
        navigate(safeRedirect ?? (res.data.user.role === 'ADMIN' ? '/admin' : '/profile'), {
          replace: true,
        });
      } else {
        const res = await authApi.register({
          name: name.trim(),
          email: email.trim(),
          password,
          phone: phone.trim() || undefined,
        });
        setSession(res.data.token, res.data.user);
        pushToast('Обліковий запис створено', 'success');
        navigate(safeRedirect ?? '/profile', { replace: true });
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Помилка автентифікації');
    } finally {
      setLoading(false);
    }
  };

  const fillDemoAccount = (demoEmail: string, demoPassword: string) => {
    setTab('login');
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError(null);
  };

  return (
    <div className="mx-auto max-w-md py-4 sm:py-8">
      <div className="mb-6">
        <div className="inline-flex items-center gap-2 text-xs leading-4 text-[var(--text-secondary)]">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden="true" />
          <span className="font-mono">
            RigLab · {tab === 'login' ? 'Автентифікація' : 'Новий акаунт'}
          </span>
        </div>
        <h1 className="mt-2 text-2xl leading-tight font-medium tracking-[-0.02em] text-[var(--text-primary)]">
          {tab === 'login' ? 'Вхід до RigLab' : 'Реєстрація в RigLab'}
        </h1>
        <p className="mt-1 text-sm leading-6 text-[var(--text-secondary)]">
          {tab === 'login'
            ? 'Керуйте збереженими збірками ПК та історією замовлень'
            : 'Створіть акаунт, щоб зберігати конфігурації та залишати відгуки'}
        </p>
      </div>

      <Card padding="lg" className="space-y-5">
        {/* Tabs */}
        <div className="grid grid-cols-2 gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-raised)] p-1">
          <button
            type="button"
            onClick={() => {
              setTab('login');
              setError(null);
            }}
            className={`h-9 rounded-md border text-sm font-medium transition-colors duration-150 ease-[var(--ease-riglab)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] cursor-pointer ${
              tab === 'login'
                ? 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Вхід
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('register');
              setError(null);
            }}
            className={`h-9 rounded-md border text-sm font-medium transition-colors duration-150 ease-[var(--ease-riglab)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] cursor-pointer ${
              tab === 'register'
                ? 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Реєстрація
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {tab === 'register' && (
            <Input
              label="Ім’я та прізвище"
              name="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Іван Коваленко"
              required
              minLength={2}
              autoComplete="name"
            />
          )}

          <Input
            label="Електронна пошта"
            name="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@riglab.ua"
            required
            autoComplete="email"
          />

          {tab === 'register' && (
            <Input
              label="Номер телефону (необов’язково)"
              name="phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+380671234567"
              minLength={7}
              maxLength={25}
              autoComplete="tel"
            />
          )}

          <Input
            label="Пароль"
            name="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={tab === 'register' ? 'Щонайменше 6 символів' : 'Введіть пароль'}
            required
            minLength={tab === 'register' ? 6 : 1}
            autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
          />

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-[var(--danger-border)] bg-[var(--danger-soft)] p-3 text-xs leading-5 text-[var(--danger)]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
              <span>{error}</span>
            </div>
          )}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={loading}
            leftIcon={
              tab === 'login' ? (
                <LogIn className="h-4 w-4" strokeWidth={1.5} />
              ) : (
                <UserPlus className="h-4 w-4" strokeWidth={1.5} />
              )
            }
            className="w-full"
          >
            {tab === 'login' ? 'Увійти' : 'Створити обліковий запис'}
          </Button>
        </form>

        {/* Demo accounts helper */}
        {tab === 'login' && (
          <div className="border-t border-[var(--border-hairline)] pt-4">
            <p className="text-xs leading-4 font-medium text-[var(--text-secondary)]">
              Демонстраційні облікові записи
            </p>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => fillDemoAccount('client@riglab.ua', 'Client123!')}
                className="flex items-center gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-3 text-left text-xs transition-[border-color,background-color] duration-150 ease-[var(--ease-riglab)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-raised)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] cursor-pointer"
              >
                <User className="h-4 w-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />
                <div className="min-w-0">
                  <div className="font-medium text-[var(--text-primary)]">Клієнт</div>
                  <div className="mt-0.5 truncate font-mono text-xs leading-4 text-[var(--text-muted)]">
                    client@riglab.ua
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => fillDemoAccount('admin@riglab.ua', 'Admin123!')}
                className="flex items-center gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-3 text-left text-xs transition-[border-color,background-color] duration-150 ease-[var(--ease-riglab)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-raised)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] cursor-pointer"
              >
                <Shield className="h-4 w-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />
                <div className="min-w-0">
                  <div className="font-medium text-[var(--text-primary)]">Адміністратор</div>
                  <div className="mt-0.5 truncate font-mono text-xs leading-4 text-[var(--text-muted)]">
                    admin@riglab.ua
                  </div>
                </div>
              </button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
