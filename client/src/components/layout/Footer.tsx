import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import { CATEGORY_LABELS_UK, CATEGORY_SLUGS } from '@riglab/shared';

function RigLabFooterMark() {
  return (
    <span
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--text-primary)] text-[var(--bg-surface)]"
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
        <rect
          x="5"
          y="5"
          width="14"
          height="14"
          rx="2"
          stroke="currentColor"
          strokeWidth="1.75"
        />
        <rect x="9.5" y="9.5" width="5" height="5" rx="0.75" fill="currentColor" />
        <path
          d="M9 2.5V5M15 2.5V5M9 19V21.5M15 19V21.5M2.5 9H5M2.5 15H5M19 9H21.5M19 15H21.5"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

export function Footer() {
  return (
    <footer className="no-print mt-16 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <Link to="/" className="inline-flex items-center gap-2.5">
            <RigLabFooterMark />
            <span className="text-base leading-none font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
              RigLab
            </span>
          </Link>
          <p className="mt-4 text-sm leading-6 text-[var(--text-secondary)]">
            Веб-орієнтована інформаційна система для підбору, перевірки сумісності та реалізації
            комплектуючих комп’ютерної техніки.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-medium text-[var(--text-primary)]">Категорії каталогу</h3>
          <ul className="mt-3 grid grid-cols-1 gap-2 text-sm text-[var(--text-secondary)]">
            {CATEGORY_SLUGS.map((slug) => (
              <li key={slug}>
                <Link
                  to={`/catalog?category=${slug}`}
                  className="transition-colors duration-150 hover:text-[var(--text-primary)]"
                >
                  {CATEGORY_LABELS_UK[slug]}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-medium text-[var(--text-primary)]">Інструменти</h3>
          <ul className="mt-3 space-y-2 text-sm text-[var(--text-secondary)]">
            <li>
              <Link
                to="/configurator"
                className="transition-colors duration-150 hover:text-[var(--text-primary)]"
              >
                Інтерактивний конфігуратор ПК
              </Link>
            </li>
            <li>
              <Link
                to="/configurator?autobuild=1"
                className="transition-colors duration-150 hover:text-[var(--text-primary)]"
              >
                Автопідбір ПК під бюджет
              </Link>
            </li>
            <li>
              <Link
                to="/compare"
                className="transition-colors duration-150 hover:text-[var(--text-primary)]"
              >
                Порівняння характеристик
              </Link>
            </li>
            <li>
              <Link
                to="/cart"
                className="transition-colors duration-150 hover:text-[var(--text-primary)]"
              >
                Кошик та замовлення
              </Link>
            </li>
            <li>
              <Link
                to="/profile"
                className="transition-colors duration-150 hover:text-[var(--text-primary)]"
              >
                Особистий кабінет
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-medium text-[var(--text-primary)]">Контакти</h3>
          <ul className="mt-3 space-y-3 text-sm text-[var(--text-secondary)]">
            <li className="flex items-start gap-2">
              <MapPin
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-muted)]"
                strokeWidth={1.5}
              />
              <span>м. Львів, вул. Степана Бандери, 12 (Шоурум та сервіс збірки)</span>
            </li>
            <li className="flex items-center gap-2">
              <Phone className="h-4 w-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />
              <span className="font-mono text-xs tabular-nums">+380 (67) 123-45-67</span>
            </li>
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.5} />
              <span className="font-mono text-xs">support@riglab.ua</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[var(--border-hairline)] px-4 py-4 text-center text-xs leading-4 text-[var(--text-muted)]">
        © {new Date().getFullYear()} RigLab — Курсовий проєкт, НУ «Львівська політехніка», кафедра
        АСУ
      </div>
    </footer>
  );
}
