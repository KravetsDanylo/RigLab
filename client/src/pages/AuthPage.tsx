import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, KeyRound, LogIn, Shield, User, UserPlus } from 'lucide-react';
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
        pushToast(`Вітаємо, ${res.data.user.name}!`, 'success');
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
        pushToast('Обліковий запис успішно створено!', 'success');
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
    <div className="mx-auto max-w-md px-4 py-10 sm:px-6">
      <div className="mb-6 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-sm">
          <KeyRound className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">
          {tab === 'login' ? 'Вхід до RigLab' : 'Реєстрація в RigLab'}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {tab === 'login'
            ? 'Керуйте збереженими збірками ПК та історією замовлень.'
            : 'Створіть акаунт, щоб зберігати конфігурації та залишати відгуки.'}
        </p>
      </div>

      <Card padding="lg" className="space-y-5">
        {/* Tabs */}
        <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => {
              setTab('login');
              setError(null);
            }}
            className={`rounded-lg py-2 text-sm font-semibold transition-colors cursor-pointer ${
              tab === 'login'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-50'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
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
            className={`rounded-lg py-2 text-sm font-semibold transition-colors cursor-pointer ${
              tab === 'register'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-50'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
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
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={loading}
            leftIcon={
              tab === 'login' ? <LogIn className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />
            }
            className="w-full"
          >
            {tab === 'login' ? 'Увійти' : 'Створити обліковий запис'}
          </Button>
        </form>

        {/* Demo accounts helper */}
        {tab === 'login' && (
          <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
            <p className="text-xs font-semibold text-slate-500 uppercase dark:text-slate-400">
              Демонстраційні облікові записи
            </p>
            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => fillDemoAccount('client@riglab.ua', 'Client123!')}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-left text-xs transition-colors hover:border-indigo-300 hover:bg-indigo-50/50 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-indigo-700 cursor-pointer"
              >
                <User className="h-4 w-4 shrink-0 text-indigo-500" />
                <div className="min-w-0">
                  <div className="font-semibold text-slate-900 dark:text-slate-100">Клієнт</div>
                  <div className="truncate text-[11px] text-slate-500">client@riglab.ua</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => fillDemoAccount('admin@riglab.ua', 'Admin123!')}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-left text-xs transition-colors hover:border-indigo-300 hover:bg-indigo-50/50 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-indigo-700 cursor-pointer"
              >
                <Shield className="h-4 w-4 shrink-0 text-amber-500" />
                <div className="min-w-0">
                  <div className="font-semibold text-slate-900 dark:text-slate-100">Адміністратор</div>
                  <div className="truncate text-[11px] text-slate-500">admin@riglab.ua</div>
                </div>
              </button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
