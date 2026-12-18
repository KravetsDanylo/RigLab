import { useEffect, useMemo, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, FileText, Printer } from 'lucide-react';
import { formatDateTimeUk } from '../../utils/formatters';
import { Button } from '../ui/Button';

interface PrintDocumentLayoutProps {
  pageTitle: string;
  documentTitle: string;
  documentSubtitle?: string;
  documentCode?: string;
  generatedAt?: string;
  headerRightExtra?: ReactNode;
  backTo: string;
  backLabel: string;
  toolbarExtra?: ReactNode;
  footerNote?: string;
  children: ReactNode;
}

const DEFAULT_PAGE_TITLE = 'RigLab — Підбір та реалізація комплектуючих ПК';

function PrintBrandMark() {
  return (
    <span
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#11161f] text-white"
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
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

export function PrintDocumentLayout({
  pageTitle,
  documentTitle,
  documentSubtitle,
  documentCode,
  generatedAt,
  headerRightExtra,
  backTo,
  backLabel,
  toolbarExtra,
  footerNote,
  children,
}: PrintDocumentLayoutProps) {
  useEffect(() => {
    document.title = pageTitle;
    return () => {
      document.title = DEFAULT_PAGE_TITLE;
    };
  }, [pageTitle]);

  const timestamp = useMemo(() => generatedAt ?? new Date().toISOString(), [generatedAt]);

  return (
    <div className="space-y-6">
      {/* Screen-only action toolbar */}
      <div className="no-print mx-auto flex w-full max-w-[210mm] flex-col gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 [box-shadow:var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <Link to={backTo}>
            <Button
              variant="outline"
              size="sm"
              leftIcon={<ArrowLeft className="h-4 w-4" strokeWidth={1.5} />}
            >
              {backLabel}
            </Button>
          </Link>
          <span className="inline-flex items-center gap-1.5 font-mono text-xs leading-4 text-[var(--text-muted)]">
            <FileText className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
            Формат A4 · 210 × 297 мм
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {toolbarExtra}
          <Button
            variant="primary"
            size="md"
            onClick={() => window.print()}
            leftIcon={<Printer className="h-4 w-4" strokeWidth={1.5} />}
          >
            Друкувати / Зберегти PDF
          </Button>
        </div>
      </div>

      {/* Printable A4 Sheet */}
      <article className="print-sheet p-5 sm:p-8 md:p-10">
        {/* Letterhead */}
        <header className="print-avoid-break flex flex-col justify-between gap-4 border-b-2 border-[#11161f] pb-4 sm:flex-row sm:items-start">
          <div className="flex items-start gap-3">
            <PrintBrandMark />
            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <span className="text-lg leading-none font-semibold tracking-[-0.02em] text-[#11161f]">
                  RigLab
                </span>
                <span className="font-mono text-[11px] text-[#475569]">riglab.ua</span>
              </div>
              <p className="mt-1 text-xs leading-4 text-[#334155]">
                Інформаційна система підбору та реалізації комплектуючих ПК
              </p>
              <p className="mt-0.5 text-[11px] leading-4 text-[#475569]">
                м. Львів, вул. Степана Бандери, 12 · +38 (032) 240-18-90 · support@riglab.ua
              </p>
            </div>
          </div>

          <div className="sm:text-right">
            <h1 className="text-sm leading-tight font-semibold tracking-[0.02em] text-[#11161f] uppercase sm:text-base">
              {documentTitle}
            </h1>
            {documentSubtitle && (
              <p className="mt-1 text-xs leading-4 text-[#334155]">{documentSubtitle}</p>
            )}
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] leading-4 tabular-nums text-[#475569] sm:justify-end">
              {documentCode && (
                <span className="font-medium text-[#11161f]">{documentCode}</span>
              )}
              <span>Сформовано: {formatDateTimeUk(timestamp)}</span>
            </div>
            {headerRightExtra && <div className="mt-2 flex sm:justify-end">{headerRightExtra}</div>}
          </div>
        </header>

        {/* Document Body */}
        <div className="mt-5 space-y-5">{children}</div>

        {/* Standardized Document Footer */}
        <footer className="print-avoid-break mt-7 flex flex-col justify-between gap-2 border-t border-[#cbd5e1] pt-3 text-[11px] leading-4 text-[#475569] sm:flex-row sm:items-center">
          <span>
            {footerNote ??
              'Документ сформовано автоматично в інформаційній системі «RigLab» (м. Львів).'}
          </span>
          <span className="font-mono tabular-nums">
            RigLab · {formatDateTimeUk(timestamp)}
          </span>
        </footer>
      </article>
    </div>
  );
}
