import { FileDown, Printer, RotateCcw } from 'lucide-react';
import { useMemo } from 'react';
import { buildLetterParts } from '../lib/correspondence';
import type { LetterDraft } from '../types';

interface LetterPreviewProps {
  draft: LetterDraft;
  customSourceName: string | null;
  isExporting: boolean;
  onExportWord: () => void;
  onClearCustomSource: () => void;
}

export function LetterPreview({
  draft,
  customSourceName,
  isExporting,
  onExportWord,
  onClearCustomSource,
}: LetterPreviewProps) {
  const parts = useMemo(
    () => buildLetterParts(draft).filter((part) => part.paragraphIndex >= 3),
    [draft],
  );

  return (
    <div className="print-only-container flex flex-col gap-3">
      {/* Toolbar above preview (hidden when printing) */}
      <div className="print-hide flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isExporting}
            onClick={onExportWord}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0f6b57] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0b5444] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f6b57] dark:bg-[#52bfa2] dark:text-[#07211a] dark:hover:bg-[#6bd0b5] whitespace-nowrap cursor-pointer"
          >
            <FileDown className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{isExporting ? 'جارٍ التصدير...' : 'تصدير ملف Word'}</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#c3d1cc] bg-white px-4 py-2.5 text-sm font-semibold text-[#16302b] transition-colors hover:bg-[#edf4f2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f6b57] dark:border-[#304540] dark:bg-[#172320] dark:text-[#e6efec] dark:hover:bg-[#1f302c] whitespace-nowrap cursor-pointer"
          >
            <Printer className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>طباعة</span>
          </button>
        </div>

        {customSourceName && (
          <div className="flex items-center gap-2 text-xs text-[#4e6560] dark:text-[#a6bbb5]">
            <span className="truncate max-w-[200px]" title={customSourceName}>
              قالب: {customSourceName}
            </span>
            <button
              type="button"
              onClick={onClearCustomSource}
              className="inline-flex items-center gap-1 font-semibold text-[#0f6b57] hover:underline dark:text-[#62c3a9] whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>القالب الرسمي</span>
            </button>
          </div>
        )}
      </div>

      {/* Official Letter Sheet */}
      <article
        className="paper-sheet rounded-2xl border border-[#d4dfdb] bg-white px-6 py-7 text-[#111111] shadow-[0_6px_28px_-10px_rgba(15,40,34,0.16)] sm:px-10 sm:py-8 dark:border-[#2a3c37]"
        aria-label="معاينة الخطاب الرسمي"
      >
        <img
          src="/moe-logo.png"
          alt="شعار وزارة التربية والتعليم"
          referrerPolicy="no-referrer"
          className="mx-auto mb-5 block max-w-[72%] h-auto"
        />

        <div className="min-h-[540px]">
          {parts.map((part, idx) => {
            const alignClass =
              part.align === 'center'
                ? 'text-center'
                : part.align === 'justify'
                  ? 'text-justify'
                  : 'text-right';
            const sizeClass = part.small ? 'text-[15px] leading-[1.6] mb-0' : 'mb-2.5';
            const weightClass = part.isHeading
              ? 'paper-heading'
              : part.bold
                ? 'font-bold'
                : '';
            const underlineClass = part.underline ? 'underline underline-offset-4' : '';

            return (
              <p
                key={`${part.paragraphIndex}-${idx}`}
                className={`${alignClass} ${sizeClass} ${weightClass} ${underlineClass} whitespace-pre-wrap`}
              >
                {part.text || '\u00a0'}
              </p>
            );
          })}
        </div>

        <footer className="mt-6 border-t-2 border-[#111111] pt-2 text-center text-[13px] leading-[1.6] text-[#111111]">
          إدارة سياسات وتطوير التعليم -{' '}
          <bdi>Teaching Policy and Development Directorate</bdi>
          <br />
          هاتف: <bdi dir="ltr">(00973) 17896020</bdi>، المنامة، مملكة البحرين
          <br />
          <bdi>teachingpolicy.dir@moe.gov.bh</bdi>{' '}
          <bdi>www.moe.gov.bh</bdi>
        </footer>
      </article>
    </div>
  );
}
