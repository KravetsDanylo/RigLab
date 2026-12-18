import { useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Cpu, Moon, Server, Sun } from 'lucide-react';
import { CATEGORY_LABELS_UK, CATEGORY_SLUGS, type HealthCheckDto } from '@riglab/shared';
import { apiRequest } from './services/apiClient';
import { useThemeStore } from './store/themeStore';

function BootstrapHome() {
  const { theme, toggleTheme } = useThemeStore();
  const [health, setHealth] = useState<HealthCheckDto | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiRequest<HealthCheckDto>('/health')
      .then((res) => {
        if (active) {
          setHealth(res.data);
          setError(null);
        }
      })
      .catch(() => {
        if (active) {
          setError('API тимчасово недоступний');
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <Cpu className="h-5 w-5" />
            </span>
            <div>
              <p className="text-lg font-bold tracking-tight">RigLab</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Підбір та реалізація комплектуючих ПК
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            {theme === 'light' ? 'Темна тема' : 'Світла тема'}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold sm:text-3xl">
                Інформаційна система RigLab ініціалізована
              </h1>
              <p className="mt-2 text-slate-600 dark:text-slate-400">
                Монорепо React 19 + Vite + Tailwind CSS v4 + Express + PostgreSQL 16 готове до
                реалізації модулів каталогу, конфігуратора та адміністрування.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm dark:border-slate-800 dark:bg-slate-950">
              <Server className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              {health ? (
                <span className="font-medium text-emerald-700 dark:text-emerald-400">
                  API активний ({health.service})
                </span>
              ) : error ? (
                <span className="font-medium text-rose-600 dark:text-rose-400">{error}</span>
              ) : (
                <span className="text-slate-500">Перевірка з’єднання з API...</span>
              )}
            </div>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {CATEGORY_SLUGS.map((slug) => (
              <div
                key={slug}
                className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm font-medium text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200"
              >
                {CATEGORY_LABELS_UK[slug]}
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}

export function App() {
  const initTheme = useThemeStore((state) => state.initTheme);

  useEffect(() => {
    initTheme();
  }, [initTheme]);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="*" element={<BootstrapHome />} />
      </Routes>
    </BrowserRouter>
  );
}
