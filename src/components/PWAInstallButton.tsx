import { Download, Share, X } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#0f6b57] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0c5646] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f6b57] dark:bg-[#52bfa2] dark:text-[#07211a] dark:hover:bg-[#6bd0b5] whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>تثبيت التطبيق</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
          onClick={() => setShowGuide(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-guide-title"
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#d2ddd9] bg-white p-6 text-[#16302b] shadow-xl dark:border-[#2a3b37] dark:bg-[#172320] dark:text-[#e6efec]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <h3 id="install-guide-title" className="text-lg font-bold">
                تثبيت «مُعِدّ المراسلات» كتطبيق
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#4e6560] transition-colors hover:bg-[#eef2f0] dark:text-[#a6bbb5] dark:hover:bg-[#22332f] cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-3 text-sm leading-relaxed text-[#2c4641] dark:text-[#cbd8d4]">
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#e6f2ee] text-xs font-bold text-[#0f6b57] dark:bg-[#1e3d35] dark:text-[#62c3a9] tabular-nums">
                    1
                  </span>
                  <span>افتح التطبيق في متصفح <strong>Safari</strong> مباشرةً.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#e6f2ee] text-xs font-bold text-[#0f6b57] dark:bg-[#1e3d35] dark:text-[#62c3a9] tabular-nums">
                    2
                  </span>
                  <span>
                    اضغط على زر <strong>المشاركة</strong>{' '}
                    <Share className="inline h-4 w-4 align-text-bottom text-[#0f6b57] dark:text-[#62c3a9]" />{' '}
                    في شريط المتصفح.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#e6f2ee] text-xs font-bold text-[#0f6b57] dark:bg-[#1e3d35] dark:text-[#62c3a9] tabular-nums">
                    3
                  </span>
                  <span>اختر <strong>إضافة إلى الشاشة الرئيسية</strong> ثم اضغط <strong>إضافة</strong>.</span>
                </li>
              </ol>
            ) : (
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#2c4641] dark:text-[#cbd8d4]">
                <p>
                  افتح رابط التطبيق مباشرةً في متصفح <strong>Chrome</strong> أو <strong>Edge</strong>{' '}
                  خارج إطار المعاينة، ثم:
                </p>
                <ol className="space-y-2.5">
                  <li className="flex items-start gap-2.5">
                    <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#e6f2ee] text-xs font-bold text-[#0f6b57] dark:bg-[#1e3d35] dark:text-[#62c3a9] tabular-nums">
                      1
                    </span>
                    <span>
                      على <strong>الكمبيوتر</strong>: اضغط أيقونة التثبيت في شريط العنوان أو قائمة المتصفح{' '}
                      <strong>(تثبيت مُعِدّ المراسلات)</strong>.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#e6f2ee] text-xs font-bold text-[#0f6b57] dark:bg-[#1e3d35] dark:text-[#62c3a9] tabular-nums">
                      2
                    </span>
                    <span>
                      على <strong>أندرويد</strong>: افتح قائمة المتصفح واختر{' '}
                      <strong>إضافة إلى الشاشة الرئيسية / تثبيت التطبيق</strong>.
                    </span>
                  </li>
                </ol>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 min-h-[44px] w-full rounded-lg border border-[#c6d3cf] bg-[#f4f7f6] px-4 py-2.5 text-sm font-semibold text-[#16302b] transition-colors hover:bg-[#e6eeec] dark:border-[#304540] dark:bg-[#1e2d29] dark:text-[#e6efec] dark:hover:bg-[#263934] cursor-pointer"
            >
              حسناً
            </button>
          </div>
        </div>
      )}
    </>
  );
}
