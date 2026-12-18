import { Link } from 'react-router-dom';
import { Cpu, Mail, MapPin, Phone } from 'lucide-react';
import { CATEGORY_LABELS_UK, CATEGORY_SLUGS } from '@riglab/shared';

export function Footer() {
  return (
    <footer className="no-print mt-16 border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Cpu className="h-5 w-5" />
            </span>
            <span className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
              RigLab
            </span>
          </Link>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Веб-орієнтована інформаційна система для інтелектуального підбору, перевірки сумісності
            та реалізації комплектуючих комп’ютерної техніки.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Категорії каталогу
          </h3>
          <ul className="mt-3 grid grid-cols-1 gap-1.5 text-sm text-slate-600 dark:text-slate-400">
            {CATEGORY_SLUGS.map((slug) => (
              <li key={slug}>
                <Link
                  to={`/catalog?category=${slug}`}
                  className="hover:text-indigo-600 dark:hover:text-indigo-400"
                >
                  {CATEGORY_LABELS_UK[slug]}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Інструменти</h3>
          <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
            <li>
              <Link to="/configurator" className="hover:text-indigo-600 dark:hover:text-indigo-400">
                Інтерактивний конфігуратор ПК
              </Link>
            </li>
            <li>
              <Link
                to="/configurator?autobuild=1"
                className="hover:text-indigo-600 dark:hover:text-indigo-400"
              >
                Автопідбір ПК під бюджет
              </Link>
            </li>
            <li>
              <Link to="/compare" className="hover:text-indigo-600 dark:hover:text-indigo-400">
                Порівняння характеристик
              </Link>
            </li>
            <li>
              <Link to="/cart" className="hover:text-indigo-600 dark:hover:text-indigo-400">
                Кошик та замовлення
              </Link>
            </li>
            <li>
              <Link to="/profile" className="hover:text-indigo-600 dark:hover:text-indigo-400">
                Особистий кабінет
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Контакти</h3>
          <ul className="mt-3 space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
              <span>м. Львів, вул. Степана Бандери, 12 (Шоурум та сервіс збірки)</span>
            </li>
            <li className="flex items-center gap-2">
              <Phone className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
              <span>+380 (67) 123-45-67</span>
            </li>
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
              <span>support@riglab.ua</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-200 px-4 py-4 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        © {new Date().getFullYear()} RigLab — Курсовий проєкт, НУ «Львівська політехніка», кафедра
        АСУ
      </div>
    </footer>
  );
}
